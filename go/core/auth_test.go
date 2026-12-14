package core

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/hyvor/sdk-go/core/coretest"
)

func TestStaticTokenProviderReturnsTheToken(t *testing.T) {
	token, err := StaticTokenProvider("fixed").Token(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	assertEqual(t, token, "fixed")
}

func TestCloudAPIKeyTokenProviderExchangesThenCaches(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(200, map[string]any{"token": "short-lived-jwt", "expires_in": 3600})

	provider := NewCloudAPIKeyTokenProvider("cloud-key", WithHTTPClient(http))

	for range 2 {
		token, err := provider.Token(context.Background())
		if err != nil {
			t.Fatal(err)
		}
		assertEqual(t, token, "short-lived-jwt")
	}

	assertEqual(t, len(http.Requests()), 1)

	request := http.LastRequest()
	assertEqual(t, request.Method, "POST")
	assertEqual(t, request.URL, "https://hyvor.com/api/cloud/token")
	assertEqual(t, string(request.Body), `{"api_key":"cloud-key"}`)
}

func TestCloudAPIKeyTokenProviderRefreshesAnExpiringToken(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(200, map[string]any{"token": "first", "expires_in": 60})
	http.QueueJSON(200, map[string]any{"token": "second", "expires_in": 60})

	provider := NewCloudAPIKeyTokenProvider("cloud-key", WithHTTPClient(http))
	now := time.Now()
	provider.now = func() time.Time { return now }

	first, _ := provider.Token(context.Background())
	assertEqual(t, first, "first")

	// within the expiry leeway: refreshed
	now = now.Add(45 * time.Second)
	second, err := provider.Token(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	assertEqual(t, second, "second")
}

func TestCloudAPIKeyTokenProviderUsesTheCloudInstance(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(200, map[string]any{"token": "jwt"})

	provider := NewCloudAPIKeyTokenProvider("cloud-key", WithHTTPClient(http), WithCloudInstance("https://hyvor.localhost/"))
	if _, err := provider.Token(context.Background()); err != nil {
		t.Fatal(err)
	}
	assertEqual(t, http.LastRequest().URL, "https://hyvor.localhost/api/cloud/token")
}

func TestCloudAPIKeyTokenProviderReturnsAuthenticationErrorWhenTheExchangeFails(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(401, map[string]any{"message": "Invalid API key"})

	_, err := NewCloudAPIKeyTokenProvider("bad-key", WithHTTPClient(http)).Token(context.Background())

	var authErr *AuthenticationError
	if !errors.As(err, &authErr) {
		t.Fatalf("expected *AuthenticationError, got %v", err)
	}
	assertEqual(t, authErr.StatusCode, 401)
}

func TestCloudAPIKeyTokenProviderReturnsAuthenticationErrorWithoutAToken(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(200, map[string]any{})

	_, err := NewCloudAPIKeyTokenProvider("key", WithHTTPClient(http)).Token(context.Background())

	var authErr *AuthenticationError
	if !errors.As(err, &authErr) {
		t.Fatalf("expected *AuthenticationError, got %v", err)
	}
}

func TestCloudAPIKeyTokenProviderWrapsANetworkError(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	cause := errors.New("connection refused")
	http.QueueError(cause)

	_, err := NewCloudAPIKeyTokenProvider("key", WithHTTPClient(http)).Token(context.Background())

	var authErr *AuthenticationError
	if !errors.As(err, &authErr) || !errors.Is(err, cause) {
		t.Fatalf("expected an *AuthenticationError wrapping the cause, got %v", err)
	}
}

func TestWithCloudAPIKeyAuthenticatesRequestsWithTheExchangedToken(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(200, map[string]any{"token": "exchanged-jwt", "expires_in": 3600})
	http.QueueJSON(200, map[string]any{})

	transport, err := NewTransport("talk", WithHTTPClient(http), WithCloudAPIKey("cloud-key"))
	if err != nil {
		t.Fatal(err)
	}
	if _, err := transport.Request(context.Background(), "GET", "/", nil, nil); err != nil {
		t.Fatal(err)
	}

	requests := http.Requests()
	assertEqual(t, len(requests), 2)
	assertEqual(t, requests[0].URL, "https://hyvor.com/api/cloud/token")
	assertEqual(t, requests[1].Header.Get("Authorization"), "Bearer exchanged-jwt")
}
