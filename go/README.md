# github.com/hyvor/sdk-go

Official Go SDK for HYVOR Products. One Go module, one package per product - you only import (and
compile) the products you use:

| Package                          | Product     |
|----------------------------------|-------------|
| `github.com/hyvor/sdk-go/talk`   | Hyvor Talk  |
| `github.com/hyvor/sdk-go/post`   | Hyvor Post  |
| `github.com/hyvor/sdk-go/relay`  | Hyvor Relay |
| `github.com/hyvor/sdk-go/blogs`  | Hyvor Blogs |
| `github.com/hyvor/sdk-go/core`   | shared options, auth and errors, used together with any product |

## Install

```bash
go get github.com/hyvor/sdk-go
```

Requires Go >= 1.24. No dependencies outside the standard library.

## Usage

### Hyvor Talk

```go
import (
    "context"

    "github.com/hyvor/sdk-go/core"
    "github.com/hyvor/sdk-go/talk"
)

ctx := context.Background()

client, err := talk.NewClient()

// resource-level access to a specific website, with its API key
website := client.Website(websiteID, core.WithAPIKey("your-website-api-key"))

err = website.Delete(ctx)
domains, err := website.Domains.Update(ctx, talk.UpdateDomainsInput{Domains: []string{"blog.example.com"}})
```

### Hyvor Post

```go
client, err := post.NewClient()

newsletter := client.Newsletter(newsletterID, core.WithAPIKey("your-newsletter-api-key"))

issues, err := newsletter.Issues.List(ctx)
```

Unlike Talk, Post's Console API doesn't embed the newsletter's ID in the URL - every request instead
carries an `X-Newsletter-Id` header.

### Hyvor Relay

```go
client, err := relay.NewClient()

// the project API key identifies the project
project := client.Project(core.WithAPIKey("your-project-api-key"))

sent, err := project.Sends.Send(ctx, relay.SendEmailInput{
    From:    relay.AddressInput{Email: "hello@example.com", Name: core.String("Hello")},
    To:      []relay.AddressInput{{Email: "user@example.com"}},
    Subject: core.String("Welcome"),
})

// query parameters are a struct of their own, {Group}{Method}Query
stats, err := project.Analytics.Stats(ctx, relay.AnalyticsStatsQuery{
    Period: core.NewOpt(relay.AnalyticsStatsQueryPeriod7d),
})
```

With org-level auth, set the project with an `X-Project-Id` header:
`client.Project(core.WithDefaultHeaders(map[string]string{"X-Project-Id": "42"}))`.

### Hyvor Blogs

```go
client, err := blogs.NewClient()

// a blog is addressed by its subdomain, not a numeric ID
blog := client.Blog("my-blog", core.WithAPIKey("your-blog-api-key"))

posts, err := blog.Posts.List(ctx, blogs.PostsListQuery{
    Status: core.NewOpt(blogs.PostsListQueryStatusPublished),
})
tag, err := blog.Tags.Create(ctx, blogs.CreateTagInput{Name: "Go"})

// file uploads take a core.UploadedFile
media, err := blog.Media.Upload(ctx, blogs.MediaUploadInput{
    File: core.UploadedFile{Filename: "logo.png", Contents: logo, ContentType: "image/png"},
})
```

### Types

Request and response DTOs are plain structs in each product's package (`talk.Website`,
`talk.CreateWebsiteInput`, ...). String enums are named string types with a constant per value
(ex: `relay.ProjectSendTypeTransactional`) - including a field's own inline enum, named after its
struct and field (ex: `talk.CreateModInputRole`, with `talk.CreateModInputRoleAdmin`).

In a request `...Input` struct, a field that's optional in the API is a `core.Opt[T]` (or a nil-able
slice/map) and is omitted from the request when unset. `core.String`, `core.Int`, `core.Float` and
`core.Bool` set one inline (`core.NewOpt` for any other type, like an enum), and `core.Null[T]()`
sends `null`:

```go
client.Org.Websites.Create(ctx, talk.CreateWebsiteInput{
    Name:       "My Blog",
    Domain:     "blog.example.com",
    StartTrial: core.Bool(false), // sent, even though it's the zero value
})
```

In a response struct, a field the API may return as `null` is a pointer. Free-form objects are
`core.Map[V]` and some lists `core.List[T]` - a plain `map[string]V` / `[]T` underneath, which also
decode the alternate JSON forms the API may send them in.

Go has no union types, so a field the API accepts in several forms uses the richest one: ex: Relay's
`SendEmailInput.From` is a `relay.AddressInput`, and `To` a list of them.

### Org-level endpoints

Resource-level API keys are generated in the Console of each product and are scoped to a single
resource, so they can't call org-level endpoints. Those need a client-level token provider:

```go
client, err := talk.NewClient(core.WithTokenProvider(core.StaticTokenProvider("your-jwt")))

// POST /api/console/v1/websites - org-level endpoint, not scoped to one website
created, err := client.Org.Websites.Create(ctx, talk.CreateWebsiteInput{
    Name:   "My Blog",
    Domain: "blog.example.com",
})
```

### Default headers

`core.WithDefaultHeaders` sets headers sent with every request of a resource client - ex: to act as
a specific moderator instead of the website owner:

```go
website := client.Website(websiteID, core.WithDefaultHeaders(map[string]string{
    "X-AUTH-USER-EMAIL": "mod@example.com",
}))
```

### Configuration

```go
client, err := talk.NewClient(
    core.WithTokenProvider(yourTokenProvider),  // for org-level endpoints
    core.WithProductURL("..."),                 // self-hosted override, see below
    core.WithLogger(slog.Default()),            // *slog.Logger, default: discards everything
    core.WithHTTPClient(yourHTTPClient),        // anything with Do(*http.Request), default: an *http.Client
    core.WithConnectTimeout(5*time.Second),     // default http client only
    core.WithRequestTimeout(10*time.Second),    // default http client only
    core.WithRetryMaxAttempts(3),
    core.WithRetryBackoffFactor(2.0),
    core.WithCloudInstance("https://hyvor.com"), // default; hyvor.com-hosted (cloud) use only
)
```

Every product's `NewClient` accepts the same options.

### Self-hosted instances

By default, requests go to `https://{product}.hyvor.com` (derived from the cloud instance, which you
normally never need to set). For a self-hosted instance, point the client directly at it:

```go
client, err := talk.NewClient(
    core.WithTokenProvider(core.StaticTokenProvider("your-jwt")),
    core.WithProductURL("https://talk.example.com"),
)
```

### Authentication

Requests are authenticated with either a resource-level API key, passed when accessing the
resource (ex: `client.Website(websiteID, core.WithAPIKey(apiKey))`), or a client-level
`core.WithTokenProvider` - a `core.TokenProvider` implementation for full control over how the
bearer token is obtained. `core.StaticTokenProvider` covers the common case of a single, pre-issued
token.

### Request options

Every API method takes a `context.Context` first (for cancellation and deadlines), and optional
per-call overrides last:

```go
created, err := client.Org.Websites.Create(ctx, input,
    core.WithRequestRetryMaxAttempts(1),
    core.WithRequestHeaders(map[string]string{"X-Custom": "value"}),
)
```

### Idempotency

Endpoints that support idempotency (ex: Relay's `Sends.Send`) send an `X-Idempotency-Key` header,
generated once per call and reused for its retries, so a retried request is only applied once. To
safely repeat a call yourself (ex: after a crash), pass your own key:

```go
sent, err := client.Project(core.WithAPIKey(apiKey)).Sends.Send(ctx, email,
    core.WithRequestIdempotencyKey("welcome-42"),
)
```

Using `core.WithRequestIdempotencyKey` on an endpoint without idempotency support returns an error.

### Errors

API errors are returned as the following types (from `core`), to be matched with `errors.As`:

- `*core.ValidationFailedError` (422) - has `Errors` (field => messages)
- `*core.RateLimitError` (429) - has `RetryAfter`
- `*core.AuthenticationError` (401/403, or no credentials configured)
- `*core.NotFoundError` (404)
- `*core.ServerError` (5xx)
- `*core.NetworkError` - the request could not be sent (connection failure, timeout, cancelled
  context); unwraps to the underlying error
- `*core.APIError` - any other error status. Every error type above except `NetworkError` also
  matches `*core.APIError`, which has `StatusCode`, `Message` and the decoded `Body`.

```go
_, err := client.Org.Websites.Create(ctx, input)

var validationErr *core.ValidationFailedError
if errors.As(err, &validationErr) {
    fmt.Println(validationErr.Errors["domain"])
}
```

Rate-limited (429) and server error (5xx) responses, and network errors, are retried automatically
with exponential backoff before the error is returned.

## Testing your code

`github.com/hyvor/sdk-go/core/coretest` has a queue-driven fake HTTP client, so code using the SDK
can be tested without a network:

```go
import "github.com/hyvor/sdk-go/core/coretest"

func TestCreateWebsite(t *testing.T) {
    http := coretest.NewFakeHTTPClient()
    http.QueueJSON(201, map[string]any{"website": map[string]any{"id": 1}})

    client, _ := talk.NewClient(
        core.WithHTTPClient(http),
        core.WithTokenProvider(core.StaticTokenProvider("test-token")),
    )

    created, err := client.Org.Websites.Create(ctx, talk.CreateWebsiteInput{Name: "X", Domain: "x.com"})
    // assert on created/err, and on what was sent:
    request := http.LastRequest()
    // request.Method, request.URL, request.Header, request.Body
}
```

## Development

This module is developed in the `go/` directory of the [hyvor/sdk](https://github.com/hyvor/sdk)
monorepo, together with the other languages' SDKs. [hyvor/sdk-go](https://github.com/hyvor/sdk-go)
is a read-only mirror it's published to - please open issues and pull requests on
[hyvor/sdk](https://github.com/hyvor/sdk) instead.

Every file in a product package (`talk/`, `post/`, ...) starting with `// Code generated` is
generated from `openapi/{product}.json` - don't edit them by hand. See
[DEV.md](https://github.com/hyvor/sdk/blob/main/DEV.md) for regenerating and running the tests.
