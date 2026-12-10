package core

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"strings"
	"sync"
	"time"
)

// TokenProvider resolves the bearer token used to authenticate requests to
// the Hyvor API.
//
// Implement this to plug in a custom way of obtaining a token (ex: one
// issued by an internal integration). It must be safe for concurrent use.
type TokenProvider interface {
	Token(ctx context.Context) (string, error)
}

// StaticTokenProvider returns a fixed, pre-obtained token (ex: a JWT issued
// by an internal integration) on every call.
type StaticTokenProvider string

// Token returns the static token.
func (p StaticTokenProvider) Token(context.Context) (string, error) {
	return string(p), nil
}

const (
	tokenExchangePath   = "/api/cloud/token"
	expiryLeeway        = 30 * time.Second
	defaultTokenExpires = time.Hour
)

// CloudAPIKeyTokenProvider exchanges a Cloud API key for a short-lived JWT,
// caching it until shortly before it expires. It's safe for concurrent use.
//
// Product clients build one automatically for WithCloudAPIKey. Build one
// yourself only to share a single token between the clients of several
// products, via WithTokenProvider.
type CloudAPIKeyTokenProvider struct {
	cloudAPIKey   string
	cloudInstance string
	httpClient    HTTPClient
	logger        *slog.Logger

	mu        sync.Mutex
	token     string
	expiresAt time.Time
	now       func() time.Time
}

// NewCloudAPIKeyTokenProvider builds a CloudAPIKeyTokenProvider. Of opts,
// only WithCloudInstance, WithHTTPClient (and the timeouts), and WithLogger
// apply; the rest are ignored.
func NewCloudAPIKeyTokenProvider(cloudAPIKey string, opts ...Option) *CloudAPIKeyTokenProvider {
	config := NewConfig(opts)

	return &CloudAPIKeyTokenProvider{
		cloudAPIKey:   cloudAPIKey,
		cloudInstance: strings.TrimRight(config.CloudInstance, "/"),
		httpClient:    config.HTTPClient,
		logger:        config.Logger,
		now:           time.Now,
	}
}

// Token returns the cached token, exchanging the cloud API key for a new one
// if there's none or it's about to expire.
func (p *CloudAPIKeyTokenProvider) Token(ctx context.Context) (string, error) {
	p.mu.Lock()
	defer p.mu.Unlock()

	if p.token != "" && p.expiresAt.After(p.now().Add(expiryLeeway)) {
		return p.token, nil
	}

	return p.exchange(ctx)
}

func (p *CloudAPIKeyTokenProvider) exchange(ctx context.Context) (string, error) {
	p.logger.DebugContext(ctx, "Hyvor SDK: exchanging cloud API key for a JWT token.")

	payload, err := json.Marshal(map[string]string{"api_key": p.cloudAPIKey})
	if err != nil {
		return "", err
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, p.cloudInstance+tokenExchangePath, bytes.NewReader(payload))
	if err != nil {
		return "", authError(0, "failed to exchange the cloud API key for a JWT token", err)
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Accept", "application/json")
	req.Header.Set("User-Agent", "hyvor/sdk-go/"+Version)

	resp, err := p.httpClient.Do(req)
	if err != nil {
		return "", authError(0, "failed to exchange the cloud API key for a JWT token", err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return "", authError(0, "failed to read the token exchange response", err)
	}

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return "", authError(resp.StatusCode, fmt.Sprintf("failed to exchange the cloud API key for a JWT token (HTTP %d)", resp.StatusCode), nil)
	}

	var data struct {
		Token     string   `json:"token"`
		ExpiresIn *float64 `json:"expires_in"`
	}
	if len(bytes.TrimSpace(body)) > 0 {
		if err := json.Unmarshal(body, &data); err != nil {
			return "", authError(resp.StatusCode, "token exchange response is not valid JSON", err)
		}
	}
	if data.Token == "" {
		return "", authError(resp.StatusCode, "token exchange response did not include a token", nil)
	}

	expiresIn := defaultTokenExpires
	if data.ExpiresIn != nil {
		expiresIn = time.Duration(*data.ExpiresIn * float64(time.Second))
	}

	p.token = data.Token
	p.expiresAt = p.now().Add(expiresIn)

	return p.token, nil
}

func authError(statusCode int, message string, cause error) *AuthenticationError {
	if cause != nil {
		message += ": " + cause.Error()
	}
	return &AuthenticationError{APIError: APIError{StatusCode: statusCode, Message: message}, Err: cause}
}
