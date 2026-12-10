// Package core is the shared HTTP transport, auth, options and errors used by
// every Hyvor product SDK package (github.com/hyvor/sdk-go/talk, .../post,
// ...).
//
// It's not used on its own: build a product client (ex: talk.NewClient) and
// pass it the options defined here (WithCloudAPIKey, WithTokenProvider,
// WithProductURL, ...). The errors returned by every API call are defined
// here too (ValidationFailedError, RateLimitError, ...), to be matched with
// errors.As.
package core
