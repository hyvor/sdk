package core

import (
	"log/slog"
	"net/http"
	"time"
)

// HTTPClient sends HTTP requests. *http.Client satisfies it; implement it to
// plug in your own HTTP stack, or to mock/record requests in tests (see
// coretest.FakeHTTPClient).
type HTTPClient interface {
	Do(req *http.Request) (*http.Response, error)
}

const (
	defaultCloudInstance      = "https://hyvor.com"
	defaultRetryMaxAttempts   = 3
	defaultRetryBackoffFactor = 2.0
	defaultConnectTimeout     = 5 * time.Second
	defaultRequestTimeout     = 10 * time.Second
)

// Config is the client-level configuration built from Options.
//
// Exported only so that Options can be defined and inspected; build a
// product client (ex: talk.NewClient) instead of using it directly.
type Config struct {
	CloudAPIKey        string
	TokenProvider      TokenProvider
	ProductURL         string
	Logger             *slog.Logger
	HTTPClient         HTTPClient
	ConnectTimeout     time.Duration
	RequestTimeout     time.Duration
	RetryMaxAttempts   int
	RetryBackoffFactor float64
	CloudInstance      string
}

// Option configures a product client (ex: talk.NewClient).
type Option func(*Config)

// NewConfig applies opts on top of the defaults.
func NewConfig(opts []Option) Config {
	c := Config{
		ConnectTimeout:     defaultConnectTimeout,
		RequestTimeout:     defaultRequestTimeout,
		RetryMaxAttempts:   defaultRetryMaxAttempts,
		RetryBackoffFactor: defaultRetryBackoffFactor,
		CloudInstance:      defaultCloudInstance,
	}
	for _, opt := range opts {
		opt(&c)
	}
	if c.Logger == nil {
		c.Logger = slog.New(slog.DiscardHandler)
	}
	if c.HTTPClient == nil {
		c.HTTPClient = newDefaultHTTPClient(c.ConnectTimeout, c.RequestTimeout)
	}
	return c
}

// WithCloudAPIKey sets a Cloud API key created at
// https://hyvor.com/account/org/api-keys by an admin of the organization.
// Scopes are pre-defined. The SDK internally exchanges it for a short-lived
// JWT from hyvor.com. Not supported on self-hosted instances.
//
// Mutually exclusive with WithTokenProvider.
func WithCloudAPIKey(cloudAPIKey string) Option {
	return func(c *Config) { c.CloudAPIKey = cloudAPIKey }
}

// WithTokenProvider sets a custom TokenProvider, for full control over how
// the bearer token is obtained (ex: a StaticTokenProvider with a JWT issued
// by an internal integration, or one CloudAPIKeyTokenProvider shared by the
// clients of several products).
//
// Mutually exclusive with WithCloudAPIKey.
func WithTokenProvider(provider TokenProvider) Option {
	return func(c *Config) { c.TokenProvider = provider }
}

// WithProductURL overrides the product URL derived from the cloud instance.
// Set this for a self-hosted instance (ex: "https://talk.example.com") to
// bypass *.hyvor.com entirely.
func WithProductURL(productURL string) Option {
	return func(c *Config) { c.ProductURL = productURL }
}

// WithLogger sets the logger. The SDK logs request retries at warning level
// and token exchanges at debug level. Default: discards everything.
func WithLogger(logger *slog.Logger) Option {
	return func(c *Config) { c.Logger = logger }
}

// WithHTTPClient sets the HTTP client used to send requests (ex: a
// custom *http.Client, or a coretest.FakeHTTPClient in tests). When set,
// WithConnectTimeout and WithRequestTimeout have no effect - configure the
// timeouts on your own client instead.
func WithHTTPClient(client HTTPClient) Option {
	return func(c *Config) { c.HTTPClient = client }
}

// WithConnectTimeout sets the maximum time to wait for a connection to be
// established and the response headers to arrive. Default: 5s.
func WithConnectTimeout(timeout time.Duration) Option {
	return func(c *Config) { c.ConnectTimeout = timeout }
}

// WithRequestTimeout sets the maximum time to wait for the entire request
// (including reading the response body) to complete. Default: 10s.
func WithRequestTimeout(timeout time.Duration) Option {
	return func(c *Config) { c.RequestTimeout = timeout }
}

// WithRetryMaxAttempts sets the maximum number of attempts (including the
// first) before giving up. Default: 3.
func WithRetryMaxAttempts(attempts int) Option {
	return func(c *Config) { c.RetryMaxAttempts = attempts }
}

// WithRetryBackoffFactor sets the multiplier applied to the base delay
// between each retry (exponential backoff). Default: 2.0.
func WithRetryBackoffFactor(factor float64) Option {
	return func(c *Config) { c.RetryBackoffFactor = factor }
}

// WithCloudInstance sets a custom cloud instance. Only relevant for
// hyvor.com-hosted (cloud) usage - end users essentially never set this;
// self-hosted users should use WithProductURL instead.
// Default: "https://hyvor.com".
func WithCloudInstance(cloudInstance string) Option {
	return func(c *Config) { c.CloudInstance = cloudInstance }
}

func newDefaultHTTPClient(connectTimeout, requestTimeout time.Duration) *http.Client {
	transport := http.DefaultTransport.(*http.Transport).Clone()
	transport.ResponseHeaderTimeout = connectTimeout
	transport.TLSHandshakeTimeout = connectTimeout

	return &http.Client{Transport: transport, Timeout: requestTimeout}
}

// ResourceOptions is the configuration of a resource client (ex: the
// *talk.WebsiteClient returned by client.Website(id)), built from
// ResourceOptions.
type ResourceOptions struct {
	APIKey  string
	Headers map[string]string
}

// ResourceOption configures a resource client (ex: client.Website(id, ...)).
type ResourceOption func(*ResourceOptions)

// NewResourceOptions applies opts.
func NewResourceOptions(opts []ResourceOption) ResourceOptions {
	o := ResourceOptions{Headers: map[string]string{}}
	for _, opt := range opts {
		opt(&o)
	}
	return o
}

// WithAPIKey authenticates the resource client with a resource-level API
// key, generated in the product's Console and scoped to that single
// resource (ex: one website), instead of the client's org-level auth.
func WithAPIKey(apiKey string) ResourceOption {
	return func(o *ResourceOptions) { o.APIKey = apiKey }
}

// WithDefaultHeaders sets headers merged into every request made through the
// resource client (and its sub-resources). Can be overridden per call with
// WithRequestHeaders. Useful, for example, to authenticate as a specific
// moderator instead of the website owner by setting X-AUTH-USER-EMAIL or
// X-AUTH-USER-SSO-ID.
func WithDefaultHeaders(headers map[string]string) ResourceOption {
	return func(o *ResourceOptions) {
		for name, value := range headers {
			o.Headers[name] = value
		}
	}
}

// RequestOptions is the per-request configuration, built from
// RequestOptions. A zero field falls back to the client's configuration.
type RequestOptions struct {
	RetryMaxAttempts   int
	RetryBackoffFactor float64
	Headers            map[string]string
}

// RequestOption overrides the client's configuration for a single API call.
type RequestOption func(*RequestOptions)

// NewRequestOptions applies opts.
func NewRequestOptions(opts []RequestOption) RequestOptions {
	o := RequestOptions{}
	for _, opt := range opts {
		opt(&o)
	}
	return o
}

// WithRequestRetryMaxAttempts overrides WithRetryMaxAttempts for one call.
func WithRequestRetryMaxAttempts(attempts int) RequestOption {
	return func(o *RequestOptions) { o.RetryMaxAttempts = attempts }
}

// WithRequestRetryBackoffFactor overrides WithRetryBackoffFactor for one call.
func WithRequestRetryBackoffFactor(factor float64) RequestOption {
	return func(o *RequestOptions) { o.RetryBackoffFactor = factor }
}

// WithRequestHeaders sets headers for one call, applied on top of (and
// overriding) any WithDefaultHeaders of the resource client.
func WithRequestHeaders(headers map[string]string) RequestOption {
	return func(o *RequestOptions) {
		if o.Headers == nil {
			o.Headers = map[string]string{}
		}
		for name, value := range headers {
			o.Headers[name] = value
		}
	}
}
