# @hyvor/sdk-{product}

Official JavaScript/TypeScript SDKs for HYVOR Products, published as one npm package per product
so you only install what you use.

## Install

```bash
npm install @hyvor/sdk-talk   # Hyvor Talk
npm install @hyvor/sdk-post   # Hyvor Post
npm install @hyvor/sdk-relay  # Hyvor Relay
npm install @hyvor/sdk-blogs  # Hyvor Blogs
```

Every package depends on `@hyvor/sdk-core` (installed automatically) for the shared HTTP transport,
auth, and exceptions - you never install `@hyvor/sdk-core` yourself.

Requires Node >= 18 (or another runtime with a global `fetch`, ex: Deno, Bun, modern browsers).
Requests are sent via the global `fetch` by default - no bundled HTTP client - unless you inject
your own via the `httpClient` option.

## Usage

### Hyvor Talk

```ts
import { TalkClient } from '@hyvor/sdk-talk';

// org-level access, via a cloud API key
const talk = new TalkClient({
    cloudApiKey: 'your-cloud-api-key', // or tokenProvider: yourTokenProviderImplementation
});

// POST /api/console/v1/websites - org-level endpoint, not scoped to one website
const newWebsite = await talk.org.websites.create({
    name: 'My Blog',
    domain: 'blog.example.com',
});

// resource-level access to a specific website (the cloud API key/token
// provider must have access to it)
const domains = await talk.website(websiteId).domains.update({ domains: ['blog.example.com'] });
const mod = await talk.website(websiteId).mods.create({ user_id: userId });
```

`talk.website(websiteId)` exposes `domains` and `mods`, plus `delete()` for the website itself -
matching the [Console API](https://talk.hyvor.com/docs/api-console).

### Hyvor Post

```ts
import { PostClient } from '@hyvor/sdk-post';

const post = new PostClient({ cloudApiKey: 'your-cloud-api-key' });

// org-level endpoints
const created = await post.org.newsletters.create({ name: 'My Newsletter', subdomain: 'my-newsletter' });

// resource-level access to a specific newsletter (the cloud API key/token
// provider must have access to it)
const newsletter = await post.newsletter(newsletterId).get();

const issues = await post.newsletter(newsletterId).issues.list();
const subscribers = await post.newsletter(newsletterId).subscribers.list();
```

`post.newsletter(newsletterId)` exposes `apiKeys`, `exports`, `imports`, `issues`, `lists`, `media`,
`sendingProfiles`, `subscriberMetadata`, `subscribers`, `templates`, and `users`, plus
`get()`/`update()`/`delete()` for the newsletter itself - matching the
[Console API](https://post.hyvor.com/docs/api-console). `post.org` exposes `newsletters` and
`domain`.

Unlike Talk, Post's Console API doesn't embed the newsletter's ID in the URL - every request instead
carries an `X-Newsletter-Id` header, which is how an org-level cloud API key (otherwise valid for
every newsletter the org can access) resolves to one specific newsletter.

### Hyvor Relay

```ts
import { Dto, RelayClient } from '@hyvor/sdk-relay';

const relay = new RelayClient({ cloudApiKey: 'your-cloud-api-key' });

// org-level endpoint
const project = await relay.org.projects.create({ name: 'My Project', send_type: Dto.ProjectSendType.TRANSACTIONAL });

// resource-level access to a specific project (the cloud API key/token
// provider must have access to it)
const sent = await relay.project(projectId).sends.send({
    from: 'hello@example.com',
    to: 'user@example.com',
    subject: 'Welcome',
    body_html: '<p>Hello!</p>',
});

const stats = await relay.project(projectId).analytics.stats({ period: '7d' });
```

`relay.project(projectId)` exposes `analytics`, `apiKeys`, `domains`, `projectUsers`, `sends`,
`suppressions`, and `webhooks`, plus `get()`/`update()` for the project itself - matching the
[Console API](https://relay.hyvor.com/docs/api-console). Like Post, requests are scoped to the
project with an `X-Project-Id` header.

### Hyvor Blogs

```ts
import { BlogsClient } from '@hyvor/sdk-blogs';

const blogs = new BlogsClient({ cloudApiKey: 'your-cloud-api-key' });

// org-level endpoint
const created = await blogs.org.blogs.create({ name: 'My Blog', subdomain: 'my-blog' });

// resource-level access to a specific blog, by its subdomain (the cloud API
// key/token provider must have access to it)
const posts = await blogs.blog('my-blog').posts.list({ status: 'published', limit: 10 });

const media = await blogs.blog('my-blog').media.upload({
    file: { filename: 'logo.png', contents: logoBytes, contentType: 'image/png' },
});
```

`blogs.blog(subdomain)` exposes `apiKeys`, `languages`, `media`, `navigations`, `posts`,
`redirects`, `routes`, `tags`, `users`, and `webhooks`, plus `get()`/`update()` for the blog
itself - matching the [Console API](https://blogs.hyvor.com/docs/api-console). Like Talk, the blog
is part of the URL (`/api/console/v0/blog/{subdomain}/...`).

### Types

Request/response DTOs are namespaced under `Dto` rather than exported individually, so they don't
clutter the package's top-level API:

```ts
import { Dto, TalkClient } from '@hyvor/sdk-talk';

function printDomain(domain: Dto.Domain) {
    console.log(domain.domain);
}

// Dto also holds the real enum values (not just types), ex:
import { Dto as PostDto, PostClient } from '@hyvor/sdk-post';

const status: PostDto.IssueStatus = PostDto.IssueStatus.SENT;
```

### Using both products together

The product clients (`TalkClient`, `PostClient`, `RelayClient`, `BlogsClient`) are fully
independent - each builds its own token provider (and thus does its own JWT exchange) when
constructed with `cloudApiKey`. If you use more than one product and want a single shared token/JWT
instead of one per client, build a `TokenProvider` once and pass it to each:

```ts
import { CloudApiKeyTokenProvider, FetchHttpClient, NullLogger } from '@hyvor/sdk-core';
import { PostClient } from '@hyvor/sdk-post';
import { TalkClient } from '@hyvor/sdk-talk';

const tokenProvider = new CloudApiKeyTokenProvider(
    'your-cloud-api-key',
    'https://hyvor.com',
    new FetchHttpClient(),
    new NullLogger(),
);

const talk = new TalkClient({ tokenProvider });
const post = new PostClient({ tokenProvider });
```

### Resource-level API keys

Resource-level API keys are generated in the Console of each product and are scoped to a single
resource (ex: one website). They can be used without any client-level auth:

```ts
const talk = new TalkClient();

const domains = await talk.website(websiteId, 'your-product-api-key').domains.update({ domains: ['blog.example.com'] });

// org-level endpoints (like talk.org.websites.create()) are not supported this
// way, since resource-level API keys are scoped to a single resource.
```

### Configuration

```ts
const talk = new TalkClient({
    cloudApiKey: '...',                 // or tokenProvider: ...
    productUrl: null,                   // self-hosted override, see below
    logger: yourLogger,                 // Logger, default: NullLogger
    httpClient: yourHttpClient,         // HttpClient, default: fetch-based
    retryMaxAttempts: 3,
    retryBackoffFactor: 2.0,
    cloudInstance: 'https://hyvor.com', // default; hyvor.com-hosted (cloud) use only, see below
});
```

Every product client accepts the same options.

### Self-hosted instances

By default, requests go to `https://{product}.hyvor.com` (derived from `cloudInstance`, which you
normally never need to set - it only matters for hyvor.com-hosted/cloud usage). If you run a
self-hosted instance, set `productUrl` instead to point the client directly at it, bypassing the
`cloudInstance`-derived URL entirely:

```ts
import { StaticTokenProvider } from '@hyvor/sdk-core';

const talk = new TalkClient({
    tokenProvider: new StaticTokenProvider('your-jwt'), // cloudApiKey/cloud token exchange isn't available self-hosted
    productUrl: 'https://talk.example.com',
});
```

`cloudApiKey` isn't supported for self-hosted instances (it depends on hyvor.com for the JWT
exchange) - use `tokenProvider` instead.

### Authentication

Every product client accepts at most one of (both are optional - see resource-level API keys
above):

- `cloudApiKey` - a Cloud API key created at `https://hyvor.com/account/org/api-keys`. The SDK
  exchanges it for a short-lived JWT internally (and refreshes it as needed).
- `tokenProvider` - a `TokenProvider` implementation for full control over how the bearer token is
  obtained. `StaticTokenProvider` (from `@hyvor/sdk-core`) is included for the common case of using
  a single, pre-issued token (ex: a JWT generated by an internal integration).

### Request options

Per-request overrides (retries, extra headers):

```ts
await talk.org.websites.create(
    { name: 'My Blog', domain: 'blog.example.com' },
    { retryMaxAttempts: 1 },
);
```

### Errors

All API errors extend `HyvorApiException` (from `@hyvor/sdk-core`):

- `ValidationFailedException` (422) - has `errors` (field => messages)
- `RateLimitException` (429) - has `retryAfterSeconds`
- `AuthenticationException` (401/403)
- `NotFoundException` (404)
- `ServerErrorException` (5xx)
- `NetworkException` - request could not be sent (connection/timeout, from the underlying `fetch`)
- `ApiException` - fallback for other error statuses

Requests to `RateLimitException`- and `ServerErrorException`-triggering statuses are retried
automatically with exponential backoff before the exception is thrown.

## Development

See [DEV.md](../DEV.md) at the repo root for running tests (with or without Docker).

## Notes

- Talk requests are sent directly to the product's own instance, derived from `cloudInstance` by
  prefixing its host with the product name - ex: `cloudInstance: 'https://hyvor.com'` (the default)
  resolves to `https://talk.hyvor.com` - unless `productUrl` is set, which is used as-is instead
  (see Self-hosted instances above). Both org-level endpoints (like `talk.org.websites.create()`)
  and resource-level ones (everything under `talk.website(id)`) go through this same per-product
  instance.
- A `cloudApiKey` is exchanged for a short-lived JWT via `POST {cloudInstance}/api/cloud/token`,
  then sent as `Authorization: Bearer <jwt>` on Talk requests. A resource-level API key (passed to
  `talk.website(id, apiKey)`) is sent the same way, as a bearer token, without any token exchange -
  even though the public Console API docs only document `X-API-KEY` auth for resource-level keys.
- Response DTOs are plain TS interfaces (not classes) - the API's JSON field names already match a
  DTO's property names one-to-one, so there's no runtime (de)normalization step, unlike the PHP
  SDK's reflection-based denormalizer.

DTO fields mirror the publicly documented
[Talk](https://talk.hyvor.com/docs/api-console), [Post](https://post.hyvor.com/docs/api-console),
[Relay](https://relay.hyvor.com/docs/api-console) and [Blogs](https://blogs.hyvor.com/docs/api-console) Console APIs one-to-one, except: request DTOs treat
an absent property as "omit this field" (so partial updates and list filters don't need every
property set), and send a `null` property as a JSON `null`.
