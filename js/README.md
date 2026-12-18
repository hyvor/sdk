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

const talk = new TalkClient();

// resource-level access to a specific website, with its API key
const website = talk.website(websiteId, 'your-website-api-key');

const domains = await website.domains.update({ domains: ['blog.example.com'] });
const mod = await website.mods.create({ user_id: userId });
```

`talk.website(websiteId)` exposes `domains` and `mods`, plus `delete()` for the website itself -
matching the [Console API](https://talk.hyvor.com/docs/api-console).

### Hyvor Post

```ts
import { PostClient } from '@hyvor/sdk-post';

const post = new PostClient();

// resource-level access to a specific newsletter, with its API key
const newsletter = post.newsletter(newsletterId, 'your-newsletter-api-key');

const issues = await newsletter.issues.list();
const subscribers = await newsletter.subscribers.list();
```

`post.newsletter(newsletterId)` exposes `apiKeys`, `exports`, `imports`, `issues`, `lists`, `media`,
`sendingProfiles`, `subscriberMetadata`, `subscribers`, `templates`, and `users`, plus
`get()`/`update()`/`delete()` for the newsletter itself - matching the
[Console API](https://post.hyvor.com/docs/api-console). `post.org` exposes `newsletters` and
`domain`.

Unlike Talk, Post's Console API doesn't embed the newsletter's ID in the URL - every request instead
carries an `X-Newsletter-Id` header.

### Hyvor Relay

```ts
import { RelayClient } from '@hyvor/sdk-relay';

const relay = new RelayClient();

// resource-level access, with a project API key (which identifies the project)
const sent = await relay.project('your-project-api-key').sends.send({
    from: 'hello@example.com',
    to: 'user@example.com',
    subject: 'Welcome',
    body_html: '<p>Hello!</p>',
});
```

`relay.project(...)` exposes `analytics`, `apiKeys`, `domains`, `projectUsers`, `sends`,
`suppressions`, and `webhooks`, plus `get()`/`update()` for the project itself - matching the
[Console API](https://relay.hyvor.com/docs/api-console). With org-level auth, set the project with
an `X-Project-Id` header: `relay.project(null, { 'X-Project-Id': String(projectId) })`.

### Hyvor Blogs

```ts
import { BlogsClient } from '@hyvor/sdk-blogs';

const blogs = new BlogsClient();

// resource-level access to a specific blog, by its subdomain, with its API key
const blog = blogs.blog('my-blog', 'your-blog-api-key');

const posts = await blog.posts.list({ status: 'published', limit: 10 });

const media = await blog.media.upload({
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

### Org-level endpoints

Resource-level API keys are generated in the Console of each product and are scoped to a single
resource, so they can't call org-level endpoints. Those need a client-level `tokenProvider`:

```ts
import { StaticTokenProvider } from '@hyvor/sdk-core';

const talk = new TalkClient({ tokenProvider: new StaticTokenProvider('your-jwt') });

// POST /api/console/v1/websites - org-level endpoint, not scoped to one website
const created = await talk.org.websites.create({ name: 'My Blog', domain: 'blog.example.com' });
```

### Configuration

```ts
const talk = new TalkClient({
    tokenProvider: yourTokenProvider,   // TokenProvider, for org-level endpoints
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
    tokenProvider: new StaticTokenProvider('your-jwt'),
    productUrl: 'https://talk.example.com',
});
```

### Authentication

Requests are authenticated with either a resource-level API key, passed when accessing the
resource (ex: `talk.website(websiteId, apiKey)`), or a client-level `tokenProvider` - a
`TokenProvider` implementation for full control over how the bearer token is obtained.
`StaticTokenProvider` (from `@hyvor/sdk-core`) covers the common case of a single, pre-issued token.

### Request options

Per-request overrides (retries, extra headers):

```ts
await talk.org.websites.create(
    { name: 'My Blog', domain: 'blog.example.com' },
    { retryMaxAttempts: 1 },
);
```

### Idempotency

Endpoints that support idempotency (ex: Relay's `sends.send()`) send an `X-Idempotency-Key`
header, generated once per call and reused for its retries, so a retried request is only applied
once. To safely repeat a call yourself (ex: after a crash), pass your own key:

```ts
await relay.project(apiKey).sends.send(email, { idempotencyKey: 'welcome-42' });
```

Setting `idempotencyKey` on an endpoint without idempotency support throws an `Error`.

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
- A resource-level API key (passed to `talk.website(id, apiKey)`) is sent as
  `Authorization: Bearer <key>`, even though the public Console API docs only document `X-API-KEY`
  auth for resource-level keys.
- Response DTOs are plain TS interfaces (not classes) - the API's JSON field names already match a
  DTO's property names one-to-one, so there's no runtime (de)normalization step, unlike the PHP
  SDK's reflection-based denormalizer.

DTO fields mirror the publicly documented
[Talk](https://talk.hyvor.com/docs/api-console), [Post](https://post.hyvor.com/docs/api-console),
[Relay](https://relay.hyvor.com/docs/api-console) and [Blogs](https://blogs.hyvor.com/docs/api-console) Console APIs one-to-one, except: request DTOs treat
an absent property as "omit this field" (so partial updates and list filters don't need every
property set), and send a `null` property as a JSON `null`.
