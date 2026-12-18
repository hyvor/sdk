package core

import (
	"bytes"
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"maps"
	"math"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"
)

const baseRetryDelay = 200 * time.Millisecond

// Transport sends API requests, retrying on 429, 5xx and network errors. Use
// a product client (ex: *talk.Client) instead of using it directly.
type Transport struct {
	httpClient         HTTPClient
	logger             *slog.Logger
	tokenProvider      TokenProvider
	baseURL            string
	retryMaxAttempts   int
	retryBackoffFactor float64
	userAgent          string

	sleep func(ctx context.Context, d time.Duration) error
}

// NewTransport builds the Transport for a product, ex: "talk".
func NewTransport(product string, opts ...Option) (*Transport, error) {
	config := NewConfig(opts)

	if config.CloudAPIKey != "" && config.TokenProvider != nil {
		return nil, errors.New("hyvor: provide either WithCloudAPIKey or WithTokenProvider, not both")
	}

	tokenProvider := config.TokenProvider
	if tokenProvider == nil && config.CloudAPIKey != "" {
		tokenProvider = NewCloudAPIKeyTokenProvider(
			config.CloudAPIKey,
			WithCloudInstance(config.CloudInstance),
			WithHTTPClient(config.HTTPClient),
			WithLogger(config.Logger),
		)
	}

	baseURL := config.ProductURL
	if baseURL == "" {
		var err error
		baseURL, err = resolveProductBaseURL(config.CloudInstance, product)
		if err != nil {
			return nil, err
		}
	}

	return &Transport{
		httpClient:         config.HTTPClient,
		logger:             config.Logger,
		tokenProvider:      tokenProvider,
		baseURL:            strings.TrimRight(baseURL, "/"),
		retryMaxAttempts:   config.RetryMaxAttempts,
		retryBackoffFactor: config.RetryBackoffFactor,
		userAgent:          fmt.Sprintf("hyvor/sdk-go-%s/%s", product, Version),
		sleep:              sleepContext,
	}, nil
}

func resolveProductBaseURL(cloudInstance, product string) (string, error) {
	u, err := url.Parse(cloudInstance)
	if err != nil || u.Scheme == "" || u.Host == "" {
		return "", fmt.Errorf("hyvor: invalid cloud instance URL %q", cloudInstance)
	}
	return fmt.Sprintf("%s://%s.%s", u.Scheme, product, u.Host), nil
}

// Request sends a request with the client's org-level auth and returns the
// response body.
func (t *Transport) Request(ctx context.Context, method, path string, body any, opts []RequestOption) ([]byte, error) {
	return t.Do(ctx, method, path, body, NewRequestOptions(opts), "", nil)
}

// RequestMultipart is Request for a multipart/form-data endpoint.
func (t *Transport) RequestMultipart(ctx context.Context, method, path string, data any, opts []RequestOption) ([]byte, error) {
	return t.DoMultipart(ctx, method, path, data, NewRequestOptions(opts), "", nil)
}

// Do sends a request and returns the response body. A non-empty apiKey is
// used instead of the client's auth, and opts.Headers override headers.
func (t *Transport) Do(
	ctx context.Context,
	method, path string,
	body any,
	opts RequestOptions,
	apiKey string,
	headers map[string]string,
) ([]byte, error) {
	if body == nil {
		return t.send(ctx, method, path, nil, "", opts, apiKey, headers)
	}

	payload, err := encodeJSON(body)
	if err != nil {
		return nil, fmt.Errorf("hyvor: encode request body: %w", err)
	}
	return t.send(ctx, method, path, payload, "application/json", opts, apiKey, headers)
}

// DoMultipart is Do for a multipart/form-data endpoint.
func (t *Transport) DoMultipart(
	ctx context.Context,
	method, path string,
	data any,
	opts RequestOptions,
	apiKey string,
	headers map[string]string,
) ([]byte, error) {
	payload, contentType, err := encodeMultipart(data)
	if err != nil {
		return nil, fmt.Errorf("hyvor: encode request body: %w", err)
	}
	return t.send(ctx, method, path, payload, contentType, opts, apiKey, headers)
}

func (t *Transport) send(
	ctx context.Context,
	method, path string,
	payload []byte,
	contentType string,
	opts RequestOptions,
	apiKey string,
	headers map[string]string,
) ([]byte, error) {
	maxAttempts := t.retryMaxAttempts
	if opts.RetryMaxAttempts > 0 {
		maxAttempts = opts.RetryMaxAttempts
	}
	maxAttempts = max(1, maxAttempts)

	backoffFactor := t.retryBackoffFactor
	if opts.RetryBackoffFactor > 0 {
		backoffFactor = opts.RetryBackoffFactor
	}

	headers, err := withIdempotencyKey(headers, opts)
	if err != nil {
		return nil, err
	}

	for attempt := 1; ; attempt++ {
		req, err := t.buildRequest(ctx, method, path, payload, contentType, apiKey, headers, opts.Headers)
		if err != nil {
			return nil, err
		}

		resp, err := t.httpClient.Do(req)
		if err != nil {
			netErr := &NetworkError{Err: err}
			// a cancelled/expired context won't succeed on a retry
			if ctx.Err() != nil || attempt >= maxAttempts {
				return nil, netErr
			}
			if err := t.waitBeforeRetry(ctx, attempt, backoffFactor, nil, netErr.Error()); err != nil {
				return nil, err
			}
			continue
		}

		respBody, readErr := io.ReadAll(resp.Body)
		resp.Body.Close()

		if resp.StatusCode >= 200 && resp.StatusCode < 300 {
			if readErr != nil {
				return nil, &NetworkError{Err: readErr}
			}
			return respBody, nil
		}

		apiErr := mapErrorResponse(resp, respBody, method, req.URL.String())

		if isRetryable(resp.StatusCode) && attempt < maxAttempts {
			if err := t.waitBeforeRetry(ctx, attempt, backoffFactor, resp, apiErr.Error()); err != nil {
				return nil, err
			}
			continue
		}

		return nil, apiErr
	}
}

// headers is the resource client's map, shared by all its calls, so it is copied
func withIdempotencyKey(headers map[string]string, opts RequestOptions) (map[string]string, error) {
	if !opts.idempotencySupported {
		if opts.IdempotencyKey != "" {
			return nil, errors.New("hyvor: this endpoint does not support idempotency, remove WithRequestIdempotencyKey")
		}
		return headers, nil
	}

	key := opts.IdempotencyKey
	if key == "" {
		key = newIdempotencyKey()
	}

	merged := make(map[string]string, len(headers)+1)
	maps.Copy(merged, headers)
	merged["X-Idempotency-Key"] = key
	return merged, nil
}

func newIdempotencyKey() string {
	b := make([]byte, 16)
	rand.Read(b)
	return hex.EncodeToString(b)
}

// json.Marshal escapes HTML, which would mangle an email body
func encodeJSON(v any) ([]byte, error) {
	var buf bytes.Buffer
	encoder := json.NewEncoder(&buf)
	encoder.SetEscapeHTML(false)
	if err := encoder.Encode(v); err != nil {
		return nil, err
	}
	return bytes.TrimRight(buf.Bytes(), "\n"), nil
}

func (t *Transport) buildRequest(
	ctx context.Context,
	method, path string,
	payload []byte,
	contentType string,
	apiKey string,
	headers map[string]string,
	optHeaders map[string]string,
) (*http.Request, error) {
	token, err := t.resolveToken(ctx, apiKey)
	if err != nil {
		return nil, err
	}

	var body io.Reader
	if payload != nil {
		body = bytes.NewReader(payload)
	}

	req, err := http.NewRequestWithContext(ctx, method, t.baseURL+path, body)
	if err != nil {
		return nil, fmt.Errorf("hyvor: build request: %w", err)
	}

	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("Accept", "application/json")
	req.Header.Set("User-Agent", t.userAgent)
	if payload != nil {
		req.Header.Set("Content-Type", contentType)
	}

	for name, value := range headers {
		req.Header.Set(name, value)
	}
	for name, value := range optHeaders {
		req.Header.Set(name, value)
	}

	return req, nil
}

func (t *Transport) resolveToken(ctx context.Context, apiKey string) (string, error) {
	if apiKey != "" {
		return apiKey, nil
	}

	if t.tokenProvider != nil {
		return t.tokenProvider.Token(ctx)
	}

	return "", &AuthenticationError{APIError: APIError{
		Message: "no credentials configured: pass core.WithCloudAPIKey/core.WithTokenProvider to the client, " +
			"or a resource-level API key when accessing the resource (ex: client.Website(id, core.WithAPIKey(key)))",
	}}
}

func (t *Transport) waitBeforeRetry(ctx context.Context, attempt int, backoffFactor float64, resp *http.Response, reason string) error {
	delay := computeBackoffDelay(attempt, backoffFactor, resp)

	t.logger.WarnContext(ctx, "Hyvor SDK: retrying request",
		slog.Int("attempt", attempt),
		slog.Duration("delay", delay),
		slog.String("reason", reason),
	)

	if err := t.sleep(ctx, delay); err != nil {
		return &NetworkError{Err: err}
	}
	return nil
}

func computeBackoffDelay(attempt int, backoffFactor float64, resp *http.Response) time.Duration {
	if resp != nil {
		if retryAfter, ok := parseRetryAfter(resp); ok {
			return retryAfter
		}
	}

	return time.Duration(math.Round(float64(baseRetryDelay) * math.Pow(backoffFactor, float64(attempt-1))))
}

func sleepContext(ctx context.Context, d time.Duration) error {
	timer := time.NewTimer(d)
	defer timer.Stop()

	select {
	case <-ctx.Done():
		return ctx.Err()
	case <-timer.C:
		return nil
	}
}

func isRetryable(statusCode int) bool {
	return statusCode == http.StatusTooManyRequests || statusCode >= 500
}

func parseRetryAfter(resp *http.Response) (time.Duration, bool) {
	header := resp.Header.Get("Retry-After")
	if header == "" {
		return 0, false
	}
	seconds, err := strconv.ParseFloat(header, 64)
	if err != nil || seconds < 0 {
		return 0, false
	}
	return time.Duration(seconds * float64(time.Second)), true
}

func mapErrorResponse(resp *http.Response, raw []byte, method, requestURL string) error {
	statusCode := resp.StatusCode

	var body any
	if len(bytes.TrimSpace(raw)) > 0 {
		if err := json.Unmarshal(raw, &body); err != nil {
			body = nil
		}
	}

	message := fmt.Sprintf("%s %s returned HTTP %d", method, requestURL, statusCode)
	if object, ok := body.(map[string]any); ok {
		if m, ok := object["message"].(string); ok {
			message = m
		}
	}

	base := APIError{StatusCode: statusCode, Message: message, Body: body}

	switch {
	case statusCode == http.StatusUnprocessableEntity:
		return &ValidationFailedError{APIError: base, Errors: normalizeValidationErrors(body)}
	case statusCode == http.StatusTooManyRequests:
		retryAfter, _ := parseRetryAfter(resp)
		return &RateLimitError{APIError: base, RetryAfter: retryAfter}
	case statusCode == http.StatusUnauthorized || statusCode == http.StatusForbidden:
		return &AuthenticationError{APIError: base}
	case statusCode == http.StatusNotFound:
		return &NotFoundError{APIError: base}
	case statusCode >= 500:
		return &ServerError{APIError: base}
	default:
		return &base
	}
}

func normalizeValidationErrors(body any) map[string][]string {
	normalized := map[string][]string{}

	object, ok := body.(map[string]any)
	if !ok {
		return normalized
	}
	fields, ok := object["errors"].(map[string]any)
	if !ok {
		return normalized
	}

	for field, messages := range fields {
		list, ok := messages.([]any)
		if !ok {
			continue
		}
		strs := []string{}
		for _, message := range list {
			if s, ok := message.(string); ok {
				strs = append(strs, s)
			}
		}
		normalized[field] = strs
	}

	return normalized
}
