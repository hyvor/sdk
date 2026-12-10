package core

import (
	"fmt"
	"time"
)

// APIError is an error response returned by the Hyvor API. Every more
// specific API error (ValidationFailedError, NotFoundError, ...) unwraps to
// it, so errors.As(err, &apiErr) matches any of them:
//
//	var apiErr *core.APIError
//	if errors.As(err, &apiErr) {
//		log.Println(apiErr.StatusCode, apiErr.Message)
//	}
//
// It's also returned as-is for an error status that doesn't map to a more
// specific type.
type APIError struct {
	// StatusCode is the HTTP status, or 0 if no response was received (ex:
	// no credentials configured).
	StatusCode int
	Message    string
	// Body is the decoded JSON response body, or nil if it was empty or not
	// JSON.
	Body any
}

func (e *APIError) Error() string {
	if e.StatusCode == 0 {
		return "hyvor: " + e.Message
	}
	return fmt.Sprintf("hyvor: %s (HTTP %d)", e.Message, e.StatusCode)
}

// AuthenticationError is returned when the API rejects the request's
// credentials (HTTP 401/403), when no credentials are configured at all, or
// when a cloud API key can't be exchanged for a token.
type AuthenticationError struct {
	APIError
	// Err is the underlying cause, if any (ex: a network error during the
	// token exchange).
	Err error
}

func (e *AuthenticationError) Unwrap() []error {
	if e.Err != nil {
		return []error{&e.APIError, e.Err}
	}
	return []error{&e.APIError}
}

// NotFoundError is returned when the requested resource does not exist
// (HTTP 404).
type NotFoundError struct{ APIError }

func (e *NotFoundError) Unwrap() error { return &e.APIError }

// ServerError is returned when the API responds with a server error (HTTP
// 5xx), after retries are exhausted.
type ServerError struct{ APIError }

func (e *ServerError) Unwrap() error { return &e.APIError }

// ValidationFailedError is returned when the API rejects a request due to
// invalid input (HTTP 422).
type ValidationFailedError struct {
	APIError
	// Errors maps a field name to its error messages.
	Errors map[string][]string
}

func (e *ValidationFailedError) Unwrap() error { return &e.APIError }

// RateLimitError is returned when the API rate limit has been exceeded (HTTP
// 429), after retries are exhausted.
type RateLimitError struct {
	APIError
	// RetryAfter is the Retry-After header's delay, or 0 if absent.
	RetryAfter time.Duration
}

func (e *RateLimitError) Unwrap() error { return &e.APIError }

// NetworkError is returned when a request could not be sent at all
// (connection failure, timeout, DNS error, context cancellation, ...), as
// opposed to the server returning an error status. It unwraps to the
// underlying error, so errors.Is(err, context.DeadlineExceeded) works.
type NetworkError struct {
	Err error
}

func (e *NetworkError) Error() string { return "hyvor: request failed: " + e.Err.Error() }

func (e *NetworkError) Unwrap() error { return e.Err }
