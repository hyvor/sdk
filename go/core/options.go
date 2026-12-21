package core

import (
	"log/slog"
	"net/http"
	"time"
)

// HTTPClient sends HTTP requests. *http.Client satisfies it.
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

// Config is built from Options. Use a product client (ex: talk.NewClient)
// instead of using it directly.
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

// WithCloudAPIKey sets a cloud API key, which is exchanged for a short-lived
// token. Not available on self-hosted instances, or with WithTokenProvider.
func WithCloudAPIKey(cloudAPIKey string) Option {
	return func(c *Config) { c.CloudAPIKey = cloudAPIKey }
}

// WithTokenProvider sets how the bearer token is obtained (ex: a
// StaticTokenProvider). Can't be used with WithCloudAPIKey.
func WithTokenProvider(provider TokenProvider) Option {
	return func(c *Config) { c.TokenProvider = provider }
}

// WithProductURL sets the product's URL, ex: "https://talk.example.com" for a
// self-hosted instance.
func WithProductURL(productURL string) Option {
	return func(c *Config) { c.ProductURL = productURL }
}

// WithLogger sets the logger. Retries are logged as warnings and token
// exchanges as debug. Default: discards everything.
func WithLogger(logger *slog.Logger) Option {
	return func(c *Config) { c.Logger = logger }
}

// WithHTTPClient sets the HTTP client (ex: a coretest.FakeHTTPClient in tests).
// WithConnectTimeout and WithRequestTimeout don't apply to it.
func WithHTTPClient(client HTTPClient) Option {
	return func(c *Config) { c.HTTPClient = client }
}

// WithConnectTimeout sets how long to wait for a connection and the response
// headers. Default: 5s.
func WithConnectTimeout(timeout time.Duration) Option {
	return func(c *Config) { c.ConnectTimeout = timeout }
}

// WithRequestTimeout sets how long a whole request can take, including
// reading the body. Default: 10s.
func WithRequestTimeout(timeout time.Duration) Option {
	return func(c *Config) { c.RequestTimeout = timeout }
}

// WithRetryMaxAttempts sets the number of attempts, including the first.
// Default: 3.
func WithRetryMaxAttempts(attempts int) Option {
	return func(c *Config) { c.RetryMaxAttempts = attempts }
}

// WithRetryBackoffFactor sets how much the delay grows after each retry.
// Default: 2.0.
func WithRetryBackoffFactor(factor float64) Option {
	return func(c *Config) { c.RetryBackoffFactor = factor }
}

// WithCloudInstance sets the instance product URLs are derived from. For a
// self-hosted instance, use WithProductURL. Default: "https://hyvor.com".
func WithCloudInstance(cloudInstance string) Option {
	return func(c *Config) { c.CloudInstance = cloudInstance }
}

func newDefaultHTTPClient(connectTimeout, requestTimeout time.Duration) *http.Client {
	transport := http.DefaultTransport.(*http.Transport).Clone()
	transport.ResponseHeaderTimeout = connectTimeout
	transport.TLSHandshakeTimeout = connectTimeout

	return &http.Client{Transport: transport, Timeout: requestTimeout}
}

// ResourceOptions is built from ResourceOption.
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

// WithAPIKey sets a resource API key, created in the product's Console, to
// use instead of the client's org-level auth.
func WithAPIKey(apiKey string) ResourceOption {
	return func(o *ResourceOptions) { o.APIKey = apiKey }
}

// WithDefaultHeaders sets headers sent with every request of the resource
// client. WithRequestHeaders overrides them for one call.
func WithDefaultHeaders(headers map[string]string) ResourceOption {
	return func(o *ResourceOptions) {
		for name, value := range headers {
			o.Headers[name] = value
		}
	}
}

// RequestOptions is built from RequestOption. A zero field uses the client's
// setting.
type RequestOptions struct {
	RetryMaxAttempts   int
	RetryBackoffFactor float64
	Headers            map[string]string
	IdempotencyKey     string

	idempotencySupported bool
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

// WithRequestHeaders sets headers for one call, overriding WithDefaultHeaders.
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

// WithRequestIdempotencyKey sets the X-Idempotency-Key header for one call,
// only on endpoints that support idempotency. Default: a generated key.
func WithRequestIdempotencyKey(key string) RequestOption {
	return func(o *RequestOptions) { o.IdempotencyKey = key }
}

// WithRequestIdempotencySupported is used by generated methods of endpoints that
// support idempotency.
func WithRequestIdempotencySupported() RequestOption {
	return func(o *RequestOptions) { o.idempotencySupported = true }
}
