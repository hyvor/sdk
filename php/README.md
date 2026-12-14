# hyvor/sdk-{product}-php

Official PHP SDKs for HYVOR Products, published as one Composer package per product so you only
install what you use.

## Install

```bash
composer require hyvor/sdk-talk   # Hyvor Talk
composer require hyvor/sdk-post   # Hyvor Post
composer require hyvor/sdk-relay  # Hyvor Relay
composer require hyvor/sdk-blogs  # Hyvor Blogs
```

Every package depends on `hyvor/sdk-core` (installed automatically) for shared HTTP transport,
auth, and serialization - you never require `hyvor/sdk-core` yourself.

Requires PHP >= 8.4. The SDKs talk HTTP through [PSR-18](https://www.php-fig.org/psr/psr-18/) /
[PSR-17](https://www.php-fig.org/psr/psr-17/) and don't ship their own HTTP client. If your
project already has one installed (Guzzle, Symfony HttpClient, Nyholm, etc.), it's discovered
automatically via [php-http/discovery](https://github.com/php-http/discovery) - no extra wiring
needed.

## Usage

### Hyvor Talk

```php
use Hyvor\Sdk\Talk\TalkClient;

// org-level access, via a cloud API key
$talk = new TalkClient(
    cloudApiKey: 'your-cloud-api-key', // or tokenProvider: new SomeTokenProviderInterface()
);

// POST /api/console/v1/websites - org-level endpoint, not scoped to one website
$created = $talk->org->websites->create(['name' => 'My Blog', 'domain' => 'blog.example.com']);

// resource-level access to a specific website (the cloud API key/token
// provider must have access to it)
$domains = $talk->website($websiteId)->domains->update(['domains' => ['blog.example.com']]);
$mod = $talk->website($websiteId)->mods->create(['user_id' => $userId]);
```

`$talk->website($websiteId)` exposes `domains` and `mods`, plus `delete()` for the website
itself - matching the [Console API](https://talk.hyvor.com/docs/api-console).

### Hyvor Post

```php
use Hyvor\Sdk\Post\PostClient;

$post = new PostClient(cloudApiKey: 'your-cloud-api-key');

// org-level endpoints
$newsletter = $post->org->newsletters->create(['name' => 'My Newsletter', 'subdomain' => 'my-newsletter']);

// resource-level access to a specific newsletter (the cloud API key/token
// provider must have access to it)
$newsletter = $post->newsletter($newsletterId)->get();

$issues = $post->newsletter($newsletterId)->issues->list();
$subscribers = $post->newsletter($newsletterId)->subscribers->list();
```

`$post->newsletter($newsletterId)` exposes `api_keys`, `exports`, `imports`, `issues`, `lists`,
`media`, `sending_profiles`, `subscriber_metadata`, `subscribers`, `templates`, and `users`, plus
`get()`/`update()`/`delete()` for the newsletter itself - matching the
[Console API](https://post.hyvor.com/docs/api-console). `$post->org` exposes `newsletters` and
`domain`.

Unlike Talk, Post's Console API doesn't embed the newsletter's ID in the URL - every request
instead carries an `X-Newsletter-Id` header, which is how an org-level cloud API key (otherwise
valid for every newsletter the org can access) resolves to one specific newsletter.

### Hyvor Relay

```php
use Hyvor\Sdk\Relay\RelayClient;

$relay = new RelayClient(cloudApiKey: 'your-cloud-api-key');

// org-level endpoint
$project = $relay->org->projects->create(['name' => 'My Project', 'send_type' => 'transactional']);

// resource-level access to a specific project (the cloud API key/token
// provider must have access to it)
$sent = $relay->project($projectId)->sends->send([
    'from' => 'hello@example.com',
    'to' => 'user@example.com',
    'subject' => 'Welcome',
    'body_html' => '<p>Hello!</p>',
]);

$stats = $relay->project($projectId)->analytics->stats(['period' => '7d']);
```

`$relay->project($projectId)` exposes `analytics`, `api_keys`, `domains`, `project_users`, `sends`,
`suppressions`, and `webhooks`, plus `get()`/`update()` for the project itself - matching the
[Console API](https://relay.hyvor.com/docs/api-console). Like Post, requests are scoped to the
project with an `X-Project-Id` header.

### Hyvor Blogs

```php
use Hyvor\Sdk\Blogs\BlogsClient;
use Hyvor\Sdk\Http\UploadedFile;

$blogs = new BlogsClient(cloudApiKey: 'your-cloud-api-key');

// org-level endpoint
$created = $blogs->org->blogs->create(['name' => 'My Blog', 'subdomain' => 'my-blog']);

// resource-level access to a specific blog, by its subdomain (the cloud API
// key/token provider must have access to it)
$posts = $blogs->blog('my-blog')->posts->list(['status' => 'published', 'limit' => 10]);

$media = $blogs->blog('my-blog')->media->upload([
    'file' => new UploadedFile('logo.png', file_get_contents('logo.png'), 'image/png'),
]);
```

`$blogs->blog($subdomain)` exposes `api_keys`, `languages`, `media`, `navigations`, `posts`,
`redirects`, `routes`, `tags`, `users`, and `webhooks`, plus `get()`/`update()` for the blog
itself - matching the [Console API](https://blogs.hyvor.com/docs/api-console). Like Talk, the blog
is part of the URL (`/api/console/v0/blog/{subdomain}/...`).

### Using both products together

The product clients (`TalkClient`, `PostClient`, `RelayClient`, `BlogsClient`) are fully
independent - each builds its own token provider (and thus does its own JWT exchange) when
constructed with `cloudApiKey`. If you use more than one product and want a single shared token/JWT
instead of one per client, build a `TokenProviderInterface` once and pass it to each:

```php
use Hyvor\Sdk\Auth\CloudApiKeyTokenProvider;
use Hyvor\Sdk\Post\PostClient;
use Hyvor\Sdk\Talk\TalkClient;

$tokenProvider = new CloudApiKeyTokenProvider('your-cloud-api-key', ...);

$talk = new TalkClient(tokenProvider: $tokenProvider);
$post = new PostClient(tokenProvider: $tokenProvider);
```

### Resource-level API keys

Resource-level API keys are generated in the Console of each product and are scoped to a
single resource (e.g. one website). They can be used without any client-level auth:

```php
$talk = new TalkClient();

$domains = $talk->website($websiteId, 'your-product-api-key')->domains->update(['domains' => ['blog.example.com']]);

// org-level endpoints (like $talk->org->websites->create()) are not supported
// this way, since resource-level API keys are scoped to a single resource.
```

### Configuration

```php
$talk = new TalkClient(
    cloudApiKey: '...',                          // or tokenProvider: ...
    productUrl: null,                            // self-hosted override, see below
    logger: $psrLogger,                          // PSR-3 logger, default NullLogger
    httpClient: $psr18Client,                    // Psr\Http\Client\ClientInterface, default: auto-discovered
    requestFactory: $psr17Factory,               // Psr\Http\Message\RequestFactoryInterface, default: auto-discovered
    streamFactory: $psr17Factory,                // Psr\Http\Message\StreamFactoryInterface, default: auto-discovered
    retryMaxAttempts: 3,
    retryBackoffFactor: 2.0,
    cloudInstance: 'https://hyvor.com',          // default; hyvor.com-hosted (cloud) use only, see below
);
```

Every product client accepts the same parameters.

### Self-hosted instances

By default, requests go to `https://{product}.hyvor.com` (derived from `cloudInstance`, which you
normally never need to set - it only matters for hyvor.com-hosted/cloud usage). If you run a
self-hosted instance, set `productUrl` instead to point the client directly at it, bypassing the
`cloudInstance`-derived URL entirely:

```php
$talk = new TalkClient(
    tokenProvider: new StaticTokenProvider('your-jwt'), // cloudApiKey/cloud token exchange isn't available self-hosted
    productUrl: 'https://talk.example.com',
);
```

`cloudApiKey` isn't supported for self-hosted instances (it depends on hyvor.com for the JWT
exchange) - use `tokenProvider` instead.

### Authentication

Every product client accepts at most one of (both are optional - see resource-level API keys
above):

- `cloudApiKey` - a Cloud API key created at `https://hyvor.com/account/org/api-keys`. The SDK
  exchanges it for a short-lived JWT internally (and refreshes it as needed).
- `tokenProvider` - a `Hyvor\Sdk\Auth\TokenProviderInterface` implementation for full control over
  how the bearer token is obtained. `Hyvor\Sdk\Auth\StaticTokenProvider` is included for the common
  case of using a single, pre-issued token (e.g. a JWT generated by an internal integration):

```php
use Hyvor\Sdk\Auth\StaticTokenProvider;

$talk = new TalkClient(
    tokenProvider: new StaticTokenProvider('your-jwt'),
);
```

### Request options

Per-request overrides (retries, extra headers):

```php
use Hyvor\Sdk\RequestOptions;

$talk->org->websites->create(
    ['name' => 'My Blog', 'domain' => 'blog.example.com'],
    new RequestOptions(retryMaxAttempts: 1),
);
```

### Acting as a specific moderator

By default, the Console API is authenticated as the website owner. To act as a different
moderator (see the Console API's "User Authentication" docs), set `X-AUTH-USER-EMAIL` or
`X-AUTH-USER-SSO-ID` - either as a default for every call made through a `Website` client and its
sub-resources:

```php
$website = $talk->website($websiteId, headers: ['X-AUTH-USER-EMAIL' => 'mod@example.com']);
$website->mods->create(['user_id' => $userId]);
```

or per call, via `RequestOptions::$headers` (overrides the client-level default for that call):

```php
$website->mods->create(
    ['user_id' => $userId],
    new RequestOptions(headers: ['X-AUTH-USER-EMAIL' => 'mod@example.com']),
);
```

### Errors

All API errors extend `Hyvor\Sdk\Exceptions\HyvorApiException`:

- `ValidationFailedException` (422) - has `$errors` (field => messages)
- `RateLimitException` (429) - has `$retryAfterSeconds`
- `AuthenticationException` (401/403)
- `NotFoundException` (404)
- `ServerErrorException` (5xx)
- `NetworkException` - request could not be sent (connection/timeout, from the underlying PSR-18 client)
- `ApiException` - fallback for other error statuses

Requests to `RateLimitException` and `ServerErrorException`-triggering statuses are retried automatically with exponential backoff before the exception is thrown.

## Testing

`hyvor/sdk-core` ships two helpers for testing code that uses the SDK, both under
`Hyvor\Sdk\Testing`:

- `FakeHttpClient` - a PSR-18 client you pass as `httpClient:` when constructing a product client
  in a test. Queue responses (or exceptions) up front with `queueResponse()`/
  `queueException()`, then make calls against the client; every request it sent is recorded in
  `$http->requests` for assertions.
- `DtoFixtures::make(SomeDto::class, overrides: [...])` - builds a JSON-shaped array for a
  response DTO, filling every field you don't override with a type-appropriate default (`null`
  for nullable fields, `''`/`0`/`false`/`[]` for scalars). Use it to build the array you hand to
  `FakeHttpClient::queueResponse()` so a test only has to specify the fields it actually cares
  about, instead of every property the DTO happens to have.

```php
use Hyvor\Sdk\Auth\StaticTokenProvider;
use Hyvor\Sdk\Talk\Dto\WebsitesCreateResponse;
use Hyvor\Sdk\Talk\TalkClient;
use Hyvor\Sdk\Testing\DtoFixtures;
use Hyvor\Sdk\Testing\FakeHttpClient;
use Nyholm\Psr7\Response;

$http = new FakeHttpClient();
$http->queueResponse(new Response(201, [], json_encode(
    DtoFixtures::make(WebsitesCreateResponse::class),
)));

$talk = new TalkClient(tokenProvider: new StaticTokenProvider('test-jwt'), httpClient: $http);
$created = $talk->org->websites->create(['name' => 'My Blog', 'domain' => 'blog.example.com']);

// $http->requests[0] is the PSR-7 RequestInterface that was sent
```

## Development

See [DEV.md](../DEV.md) at the repo root for running tests (with or without Docker).

## Notes

- Talk requests are sent directly to the product's own instance, derived from `cloudInstance` by
  prefixing its host with the product name - e.g. `cloudInstance: 'https://hyvor.com'` (the
  default) resolves to `https://talk.hyvor.com` - unless `productUrl` is set, which is used as-is
  instead (see Self-hosted instances above). Both org-level endpoints (like
  `$talk->org->websites->create()`) and resource-level ones (everything under
  `$talk->website($id)`) go through this same per-product instance.
- A `cloudApiKey` is exchanged for a short-lived JWT via `POST {cloudInstance}/api/cloud/token`,
  then sent as `Authorization: Bearer <jwt>` on Talk requests. A resource-level API key (passed to
  `$talk->website($id, $apiKey)`) is sent the same way, as a bearer token, without any
  token exchange - even though the public Console API docs only document `X-API-KEY` auth for
  resource-level keys.

Request inputs are plain arrays, typed with PHPDoc array shapes generated from the Console API
specs: keys you leave out aren't sent, and a `null` value is sent as a JSON `null`. Response DTOs
mirror the publicly documented Console APIs one-to-one.

- Post's and Relay's Console API paths (unlike Talk's) don't embed any resource ID - `GET /issues`,
  not `GET /{newsletterId}/issues`. `$post->newsletter($id)` instead sends `X-Newsletter-Id: $id`
  (and `$relay->project($id)` sends `X-Project-Id: $id`) as a default header on every request made
  through it and its sub-resources, which is what lets an org-level cloud API key (otherwise valid
  for every resource the org can access) resolve to one specific resource.
