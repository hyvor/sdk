package core

import (
	"fmt"
	"time"
)

// APIError is an error response from the API. Every more specific error
// (ValidationFailedError, NotFoundError, ...) also matches it:
//
//	var apiErr *core.APIError
//	if errors.As(err, &apiErr) {
//		log.Println(apiErr.StatusCode, apiErr.Message)
//	}
//
// It's returned as-is for a status with no more specific error.
type APIError struct {
	// 0 if no response was received
	StatusCode int
	Message    string
	// nil if the body was empty or not JSON
	Body any
}

func (e *APIError) Error() string {
	if e.StatusCode == 0 {
		return "hyvor: " + e.Message
	}
	return fmt.Sprintf("hyvor: %s (HTTP %d)", e.Message, e.StatusCode)
}

// AuthenticationError is returned for HTTP 401/403, when no credentials are
// configured, or when a cloud API key can't be exchanged for a token.
type AuthenticationError struct {
	APIError
	// the cause, if any
	Err error
}

func (e *AuthenticationError) Unwrap() []error {
	if e.Err != nil {
		return []error{&e.APIError, e.Err}
	}
	return []error{&e.APIError}
}

// NotFoundError is returned for HTTP 404.
type NotFoundError struct{ APIError }

func (e *NotFoundError) Unwrap() error { return &e.APIError }

// ServerError is returned for HTTP 5xx, once retries run out.
type ServerError struct{ APIError }

func (e *ServerError) Unwrap() error { return &e.APIError }

// ValidationFailedError is returned for HTTP 422.
type ValidationFailedError struct {
	APIError
	// field name => error messages
	Errors map[string][]string
}

func (e *ValidationFailedError) Unwrap() error { return &e.APIError }

// RateLimitError is returned for HTTP 429, once retries run out.
type RateLimitError struct {
	APIError
	// from the Retry-After header, 0 if absent
	RetryAfter time.Duration
}

func (e *RateLimitError) Unwrap() error { return &e.APIError }

// NetworkError is returned when a request couldn't be sent (connection
// failure, timeout, cancelled context, ...). It unwraps to the cause, so
// errors.Is(err, context.DeadlineExceeded) works.
type NetworkError struct {
	Err error
}

func (e *NetworkError) Error() string { return "hyvor: request failed: " + e.Err.Error() }

func (e *NetworkError) Unwrap() error { return e.Err }
