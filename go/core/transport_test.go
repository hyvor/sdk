package core

import (
	"context"
	"errors"
	"net/http"
	"regexp"
	"strings"
	"testing"
	"time"

	"github.com/hyvor/sdk-go/core/coretest"
)

func newTestTransport(t *testing.T, http *coretest.FakeHTTPClient, opts ...Option) *Transport {
	t.Helper()

	transport, err := NewTransport("talk", append([]Option{
		WithHTTPClient(http),
		WithTokenProvider(StaticTokenProvider("test-jwt")),
	}, opts...)...)
	if err != nil {
		t.Fatal(err)
	}
	// keep tests fast: retries don't actually wait
	transport.sleep = func(context.Context, time.Duration) error { return nil }

	return transport
}

func TestTransportSendsAnAuthenticatedRequestAndDecodesTheBody(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(200, map[string]any{"id": 1, "name": "My Blog"})

	raw, err := newTestTransport(t, http).Request(context.Background(), "GET", "/api/console/v1/1/website", nil, nil)
	if err != nil {
		t.Fatal(err)
	}

	result, err := DecodeRaw(raw)
	if err != nil {
		t.Fatal(err)
	}
	if got := result.(map[string]any)["name"]; got != "My Blog" {
		t.Errorf("name = %v", got)
	}

	request := http.LastRequest()
	assertEqual(t, request.URL, "https://talk.hyvor.com/api/console/v1/1/website")
	assertEqual(t, request.Header.Get("Authorization"), "Bearer test-jwt")
	assertEqual(t, request.Header.Get("Accept"), "application/json")
	assertEqual(t, request.Header.Get("User-Agent"), "hyvor/sdk-go-talk/"+Version)
	assertEqual(t, request.Header.Get("Content-Type"), "")
	if request.Body != nil {
		t.Errorf("expected no body, got %q", request.Body)
	}
}

func TestTransportSendsAJSONBody(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(200, map[string]any{})

	body := struct {
		Name string `json:"name"`
	}{Name: "X"}

	if _, err := newTestTransport(t, http).Request(context.Background(), "POST", "/api/console/v1/websites", body, nil); err != nil {
		t.Fatal(err)
	}

	request := http.LastRequest()
	assertEqual(t, string(request.Body), `{"name":"X"}`)
	assertEqual(t, request.Header.Get("Content-Type"), "application/json")
}

func TestTransportSendsAMultipartBody(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(200, map[string]any{})

	data := struct {
		Name   Opt[string]       `json:"name,omitzero"`
		PostID Opt[int]          `json:"post_id,omitzero"`
		File   UploadedFile      `json:"file"`
		Thumb  Opt[UploadedFile] `json:"thumb,omitzero"`
	}{Name: String("Logo"), File: UploadedFile{Filename: "a.png", Contents: []byte("PNGDATA"), ContentType: "image/png"}}

	if _, err := newTestTransport(t, http).RequestMultipart(context.Background(), "POST", "/media", data, nil); err != nil {
		t.Fatal(err)
	}

	request := http.LastRequest()
	if !strings.HasPrefix(request.Header.Get("Content-Type"), "multipart/form-data; boundary=") {
		t.Errorf("Content-Type = %q", request.Header.Get("Content-Type"))
	}
	body := string(request.Body)
	for _, want := range []string{
		"Content-Disposition: form-data; name=\"name\"\r\n\r\nLogo\r\n",
		"Content-Disposition: form-data; name=\"file\"; filename=\"a.png\"\r\nContent-Type: image/png\r\n\r\nPNGDATA\r\n",
	} {
		if !strings.Contains(body, want) {
			t.Errorf("body is missing %q:\n%s", want, body)
		}
	}
	if strings.Contains(body, "post_id") || strings.Contains(body, "thumb") {
		t.Errorf("expected nil fields to be skipped:\n%s", body)
	}
}

func TestTransportRequestOptionHeadersOverrideClientHeaders(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(200, map[string]any{})

	_, err := newTestTransport(t, http).Do(
		context.Background(), "GET", "/", nil,
		NewRequestOptions([]RequestOption{WithRequestHeaders(map[string]string{"X-B": "request"})}),
		"",
		map[string]string{"X-A": "default", "X-B": "default"},
	)
	if err != nil {
		t.Fatal(err)
	}

	request := http.LastRequest()
	assertEqual(t, request.Header.Get("X-A"), "default")
	assertEqual(t, request.Header.Get("X-B"), "request")
}

func TestTransportAPIKeyOverridesTheTokenProvider(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(200, map[string]any{})

	if _, err := newTestTransport(t, http).Do(context.Background(), "GET", "/", nil, RequestOptions{}, "resource-key", nil); err != nil {
		t.Fatal(err)
	}
	assertEqual(t, http.LastRequest().Header.Get("Authorization"), "Bearer resource-key")
}

func TestTransportReturnsAnAuthenticationErrorWithoutCredentials(t *testing.T) {
	http := coretest.NewFakeHTTPClient()

	transport, err := NewTransport("talk", WithHTTPClient(http))
	if err != nil {
		t.Fatal(err)
	}

	_, err = transport.Request(context.Background(), "GET", "/", nil, nil)

	var authErr *AuthenticationError
	if !errors.As(err, &authErr) {
		t.Fatalf("expected *AuthenticationError, got %v", err)
	}
	assertEqual(t, len(http.Requests()), 0)
}

func TestTransportMapsErrorStatuses(t *testing.T) {
	cases := []struct {
		status int
		check  func(error) bool
	}{
		{400, func(err error) bool { var e *APIError; return errors.As(err, &e) && e.StatusCode == 400 }},
		{401, func(err error) bool { var e *AuthenticationError; return errors.As(err, &e) }},
		{403, func(err error) bool { var e *AuthenticationError; return errors.As(err, &e) }},
		{404, func(err error) bool { var e *NotFoundError; return errors.As(err, &e) }},
		{409, func(err error) bool { var e *APIError; return errors.As(err, &e) && e.StatusCode == 409 }},
		{422, func(err error) bool { var e *ValidationFailedError; return errors.As(err, &e) }},
		{429, func(err error) bool { var e *RateLimitError; return errors.As(err, &e) }},
		{500, func(err error) bool { var e *ServerError; return errors.As(err, &e) }},
		{503, func(err error) bool { var e *ServerError; return errors.As(err, &e) }},
	}

	for _, c := range cases {
		http := coretest.NewFakeHTTPClient()
		http.QueueJSON(c.status, map[string]any{"message": "nope"})

		_, err := newTestTransport(t, http, WithRetryMaxAttempts(1)).Request(context.Background(), "GET", "/", nil, nil)
		if !c.check(err) {
			t.Errorf("HTTP %d: unexpected error %T: %v", c.status, err, err)
		}

		// every API error also matches *APIError
		var apiErr *APIError
		if !errors.As(err, &apiErr) || apiErr.StatusCode != c.status || apiErr.Message != "nope" {
			t.Errorf("HTTP %d: expected a matching *APIError, got %v", c.status, err)
		}
	}
}

func TestTransportFallsBackToAGenericErrorMessage(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueResponse(coretest.Response{StatusCode: 404, Body: []byte("not json")})

	_, err := newTestTransport(t, http).Request(context.Background(), "GET", "/missing", nil, nil)

	var notFound *NotFoundError
	if !errors.As(err, &notFound) {
		t.Fatalf("expected *NotFoundError, got %v", err)
	}
	assertEqual(t, notFound.Message, "GET https://talk.hyvor.com/missing returned HTTP 404")
	if notFound.Body != nil {
		t.Errorf("expected a nil body, got %v", notFound.Body)
	}
}

func TestTransportExposesValidationErrorsAndDoesNotRetryThem(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(422, map[string]any{
		"message": "The given data was invalid.",
		"errors":  map[string]any{"domain": []string{"The domain has already been taken."}},
	})

	_, err := newTestTransport(t, http).Request(context.Background(), "POST", "/api/console/v1/websites", map[string]any{"name": "X"}, nil)

	var validationErr *ValidationFailedError
	if !errors.As(err, &validationErr) {
		t.Fatalf("expected *ValidationFailedError, got %T: %v", err, err)
	}
	assertEqual(t, validationErr.StatusCode, 422)
	assertEqual(t, validationErr.Message, "The given data was invalid.")
	assertEqual(t, validationErr.Errors["domain"][0], "The domain has already been taken.")
	assertEqual(t, len(http.Requests()), 1)
}

func TestTransportRetriesRateLimitsAndServerErrors(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(429, map[string]any{"message": "Too many requests"})
	http.QueueJSON(503, map[string]any{"message": "Unavailable"})
	http.QueueJSON(200, map[string]any{"ok": true})

	raw, err := newTestTransport(t, http).Request(context.Background(), "GET", "/", nil, nil)
	if err != nil {
		t.Fatal(err)
	}
	assertEqual(t, string(raw), `{"ok":true}`)
	assertEqual(t, len(http.Requests()), 3)
}

func TestTransportGivesUpAfterRetryMaxAttempts(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(500, map[string]any{"message": "Server error"})
	http.QueueJSON(500, map[string]any{"message": "Server error"})

	_, err := newTestTransport(t, http, WithRetryMaxAttempts(2)).Request(context.Background(), "GET", "/", nil, nil)

	var serverErr *ServerError
	if !errors.As(err, &serverErr) {
		t.Fatalf("expected *ServerError, got %T: %v", err, err)
	}
	assertEqual(t, len(http.Requests()), 2)
}

func TestTransportRequestOptionsOverrideRetryMaxAttempts(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(500, map[string]any{})

	_, err := newTestTransport(t, http).Request(context.Background(), "GET", "/", nil, []RequestOption{WithRequestRetryMaxAttempts(1)})

	if err == nil {
		t.Fatal("expected an error")
	}
	assertEqual(t, len(http.Requests()), 1)
}

func TestTransportSurfacesRetryAfterWhenRateLimitRetriesAreExhausted(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(429, map[string]any{"message": "Too many requests"}, "Retry-After", "5")

	_, err := newTestTransport(t, http, WithRetryMaxAttempts(1)).Request(context.Background(), "GET", "/", nil, nil)

	var rateLimitErr *RateLimitError
	if !errors.As(err, &rateLimitErr) {
		t.Fatalf("expected *RateLimitError, got %T: %v", err, err)
	}
	assertEqual(t, rateLimitErr.RetryAfter, 5*time.Second)
}

func TestTransportRetriesANetworkError(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueError(errors.New("connection refused"))
	http.QueueJSON(200, map[string]any{"ok": true})

	if _, err := newTestTransport(t, http, WithRetryMaxAttempts(2)).Request(context.Background(), "GET", "/", nil, nil); err != nil {
		t.Fatal(err)
	}
	assertEqual(t, len(http.Requests()), 2)
}

func TestTransportReturnsANetworkErrorAfterRetriesAreExhausted(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	cause := errors.New("timeout")
	http.QueueError(cause)
	http.QueueError(cause)

	_, err := newTestTransport(t, http, WithRetryMaxAttempts(2)).Request(context.Background(), "GET", "/", nil, nil)

	var networkErr *NetworkError
	if !errors.As(err, &networkErr) {
		t.Fatalf("expected *NetworkError, got %T: %v", err, err)
	}
	if !errors.Is(err, cause) {
		t.Error("expected the NetworkError to unwrap to its cause")
	}
}

func TestTransportDoesNotRetryACancelledContext(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueError(context.Canceled)
	http.QueueJSON(200, map[string]any{})

	ctx, cancel := context.WithCancel(context.Background())
	cancel()

	_, err := newTestTransport(t, http).Request(ctx, "GET", "/", nil, nil)

	if !errors.Is(err, context.Canceled) {
		t.Fatalf("expected context.Canceled, got %v", err)
	}
	assertEqual(t, len(http.Requests()), 1)
}

func TestTransportUsesRetryAfterAsTheBackoffDelay(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(429, map[string]any{}, "Retry-After", "2")
	http.QueueJSON(200, map[string]any{})

	transport := newTestTransport(t, http)
	var delays []time.Duration
	transport.sleep = func(_ context.Context, d time.Duration) error {
		delays = append(delays, d)
		return nil
	}

	if _, err := transport.Request(context.Background(), "GET", "/", nil, nil); err != nil {
		t.Fatal(err)
	}
	assertEqual(t, len(delays), 1)
	assertEqual(t, delays[0], 2*time.Second)
}

func TestTransportBacksOffExponentially(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(503, map[string]any{})
	http.QueueJSON(503, map[string]any{})
	http.QueueJSON(200, map[string]any{})

	transport := newTestTransport(t, http, WithRetryBackoffFactor(3))
	var delays []time.Duration
	transport.sleep = func(_ context.Context, d time.Duration) error {
		delays = append(delays, d)
		return nil
	}

	if _, err := transport.Request(context.Background(), "GET", "/", nil, nil); err != nil {
		t.Fatal(err)
	}
	assertEqual(t, len(delays), 2)
	assertEqual(t, delays[0], 200*time.Millisecond)
	assertEqual(t, delays[1], 600*time.Millisecond)
}

func TestTransportSendsTheSameGeneratedIdempotencyKeyOnRetries(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(503, map[string]any{})
	http.QueueError(errors.New("connection refused"))
	http.QueueJSON(200, map[string]any{})

	headers := map[string]string{"X-A": "default"}
	_, err := newTestTransport(t, http).Do(
		context.Background(), "POST", "/", nil,
		NewRequestOptions([]RequestOption{WithRequestIdempotencySupported()}),
		"",
		headers,
	)
	if err != nil {
		t.Fatal(err)
	}

	requests := http.Requests()
	key := requests[0].Header.Get("X-Idempotency-Key")
	if !regexp.MustCompile(`^[0-9a-f]{32}$`).MatchString(key) {
		t.Errorf("X-Idempotency-Key = %q, expected 32 hex characters", key)
	}
	assertEqual(t, len(requests), 3)
	for _, request := range requests {
		assertEqual(t, request.Header.Get("X-Idempotency-Key"), key)
	}
	assertEqual(t, len(headers), 1)
}

func TestTransportSendsTheGivenIdempotencyKey(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(200, map[string]any{})

	if _, err := newTestTransport(t, http).Request(context.Background(), "POST", "/", nil, []RequestOption{WithRequestIdempotencyKey("order-1"), WithRequestIdempotencySupported()}); err != nil {
		t.Fatal(err)
	}

	assertEqual(t, http.LastRequest().Header.Get("X-Idempotency-Key"), "order-1")
}

func TestTransportRejectsAnIdempotencyKeyForAnEndpointWithoutIdempotency(t *testing.T) {
	http := coretest.NewFakeHTTPClient()

	_, err := newTestTransport(t, http).Request(context.Background(), "POST", "/", nil, []RequestOption{WithRequestIdempotencyKey("order-1")})

	if err == nil || !strings.Contains(err.Error(), "does not support idempotency") {
		t.Fatalf("expected an idempotency error, got %v", err)
	}
	assertEqual(t, len(http.Requests()), 0)
}

func TestNewTransportRejectsBothCloudAPIKeyAndTokenProvider(t *testing.T) {
	_, err := NewTransport("talk", WithCloudAPIKey("key"), WithTokenProvider(StaticTokenProvider("token")))
	if err == nil {
		t.Fatal("expected an error")
	}
}

func TestNewTransportResolvesTheProductURL(t *testing.T) {
	cases := []struct {
		opts []Option
		want string
	}{
		{nil, "https://post.hyvor.com/x"},
		{[]Option{WithCloudInstance("http://hyvor.localhost:8080")}, "http://post.hyvor.localhost:8080/x"},
		{[]Option{WithProductURL("https://post.example.com/")}, "https://post.example.com/x"},
	}

	for _, c := range cases {
		http := coretest.NewFakeHTTPClient()
		http.QueueJSON(200, map[string]any{})

		transport, err := NewTransport("post", append([]Option{WithHTTPClient(http), WithTokenProvider(StaticTokenProvider("t"))}, c.opts...)...)
		if err != nil {
			t.Fatal(err)
		}
		if _, err := transport.Request(context.Background(), "GET", "/x", nil, nil); err != nil {
			t.Fatal(err)
		}
		assertEqual(t, http.LastRequest().URL, c.want)
	}
}

func TestNewTransportRejectsAnInvalidCloudInstance(t *testing.T) {
	if _, err := NewTransport("talk", WithCloudInstance("not a url")); err == nil {
		t.Fatal("expected an error")
	}
}

func TestDefaultHTTPClientTimeouts(t *testing.T) {
	config := NewConfig([]Option{WithConnectTimeout(time.Second), WithRequestTimeout(3 * time.Second)})

	client, ok := config.HTTPClient.(*http.Client)
	if !ok {
		t.Fatalf("expected *http.Client, got %T", config.HTTPClient)
	}
	assertEqual(t, client.Timeout, 3*time.Second)
	assertEqual(t, client.Transport.(*http.Transport).ResponseHeaderTimeout, time.Second)
}

func assertEqual[T comparable](t *testing.T, got, want T) {
	t.Helper()
	if got != want {
		t.Errorf("got %v, want %v", got, want)
	}
}
