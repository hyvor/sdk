<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs;

use Hyvor\Sdk\Blogs\Blog\ApiKeysResource;
use Hyvor\Sdk\Blogs\Blog\LanguagesResource;
use Hyvor\Sdk\Blogs\Blog\MediaResource;
use Hyvor\Sdk\Blogs\Blog\NavigationsResource;
use Hyvor\Sdk\Blogs\Blog\PostsResource;
use Hyvor\Sdk\Blogs\Blog\RedirectsResource;
use Hyvor\Sdk\Blogs\Blog\RoutesResource;
use Hyvor\Sdk\Blogs\Blog\TagsResource;
use Hyvor\Sdk\Blogs\Blog\UsersResource;
use Hyvor\Sdk\Blogs\Blog\WebhooksResource;
use Hyvor\Sdk\Blogs\Dto\Blog as DtoBlog;
use Hyvor\Sdk\Blogs\Dto\BlogGetResponse;
use Hyvor\Sdk\Blogs\Dto\BlogVariant;
use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\Http\Transport;
use Hyvor\Sdk\Http\UploadedFile;
use Hyvor\Sdk\RequestOptions;

/**
 * Resource-level access to a single blog, accessible via
 * `$client->blog($subdomain)`.
 *
 * Authenticated either with the client's org-level auth (a cloud API
 * key or token provider, which must have access to this blog), or
 * with a resource-level API key, passed as `$apiKey`.
 */
final class Blog
{
    public readonly ApiKeysResource $api_keys;
    public readonly LanguagesResource $languages;
    public readonly MediaResource $media;
    public readonly NavigationsResource $navigations;
    public readonly PostsResource $posts;
    public readonly RedirectsResource $redirects;
    public readonly RoutesResource $routes;
    public readonly TagsResource $tags;
    public readonly UsersResource $users;
    public readonly WebhooksResource $webhooks;

    /**
     * @param array<string, string> $headers Default headers merged into
     *  every request made through this client and its sub-resources.
     */
    public function __construct(
        public readonly Transport $transport,
        private readonly string $subdomain,
        private readonly ?string $apiKey = null,
        private readonly array $headers = [],
    ) {
        $this->api_keys = new ApiKeysResource($this);
        $this->languages = new LanguagesResource($this);
        $this->media = new MediaResource($this);
        $this->navigations = new NavigationsResource($this);
        $this->posts = new PostsResource($this);
        $this->redirects = new RedirectsResource($this);
        $this->routes = new RoutesResource($this);
        $this->tags = new TagsResource($this);
        $this->users = new UsersResource($this);
        $this->webhooks = new WebhooksResource($this);
    }

    public function path(string $suffix = ''): string
    {
        return '/api/console/v0/blog/' . rawurlencode($this->subdomain) . $suffix;
    }

    /**
     * @param array<mixed>|null $jsonBody
     * @return array<mixed>
     *
     * @throws HyvorApiException
     */
    public function request(
        string $method,
        string $path,
        ?array $jsonBody = null,
        ?RequestOptions $options = null,
        bool $idempotent = false,
    ): array {
        return $this->transport->request($method, $path, $jsonBody, $options, $this->apiKey, $this->headers, $idempotent);
    }

    /**
     * @param array<string, scalar|null> $fields
     * @param array<string, UploadedFile|null> $files
     * @return array<mixed>
     *
     * @throws HyvorApiException
     */
    public function requestMultipart(
        string $method,
        string $path,
        array $fields,
        array $files,
        ?RequestOptions $options = null,
        bool $idempotent = false,
    ): array {
        return $this->transport->requestMultipart($method, $path, $fields, $files, $options, $this->apiKey, $this->headers, $idempotent);
    }

    /**
     * Get the blog
     *
     * Returns the blog along with its post counts, a preview of users, tags and languages, integrations, and the scopes of the current authorization.
     *
     * GET /blog
     *
     * @throws HyvorApiException
     */
    public function get(?RequestOptions $options = null): BlogGetResponse
    {
        $result = $this->request('GET', $this->path('/blog'), null, $options);

        return $this->transport->denormalize($result, BlogGetResponse::class);
    }

    /**
     * Update the blog
     *
     * Updates the blog settings. Only the provided fields are updated.
     *
     * PATCH /blog
     *
     * @param array{
     *     subdomain?: string|null,
     *     hosting_redirect_subdomain?: bool|null,
     *     embeddable?: bool|null,
     *     embedding_domains?: string|null,
     *     logo_url?: string|null,
     *     icon_url?: string|null,
     *     cover_url?: string|null,
     *     social_facebook?: string|null,
     *     social_twitter?: string|null,
     *     social_linkedin?: string|null,
     *     social_youtube?: string|null,
     *     social_tiktok?: string|null,
     *     social_instagram?: string|null,
     *     social_github?: string|null,
     *     code_head?: string|null,
     *     code_foot?: string|null,
     *     seo_indexing?: bool|null,
     *     seo_robots_txt?: string|null,
     *     seo_external_links_follow?: 'follow'|'nofollow'|null,
     *     seo_rich_schema?: bool|null,
     *     comments_code?: string|null,
     *     newsletter_code?: string|null,
     *     color_modes?: 'light'|'dark'|'both'|null,
     *     color_mode_default?: 'light'|'dark'|'os'|null,
     *     syntax_on?: bool|null,
     *     syntax_line_numbers?: bool|null,
     *     syntax_theme?: string|null,
     *     heading_anchors?: bool|null,
     *     link_analysis_enabled?: bool|null,
     *     link_analysis_email_report?: 'never'|'broken'|'always'|null,
     *     ai_model?: 'gpt-5.6-luna'|'gpt-5.6-terra'|'gpt-5.6-sol'|'claude-sonnet-5'|'claude-opus-5'|'mistral-small-latest'|'mistral-medium-latest'|'mistral-large-latest'|'zai-glm-5-2'|null,
     *     ai_translation_enabled?: bool|null,
     *     ai_agent?: bool|null,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function update(array $data, ?RequestOptions $options = null): DtoBlog
    {
        $result = $this->request('PATCH', $this->path('/blog'), $data, $options);

        return $this->transport->denormalize($result, DtoBlog::class);
    }

    /**
     * Create a blog variant
     *
     * Creates the blog variant (name, description, etc.) for a language.
     *
     * POST /blog/variant
     *
     * @param array{
     *     language_id: int,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function createVariant(array $data, ?RequestOptions $options = null): BlogVariant
    {
        $result = $this->request('POST', $this->path('/blog/variant'), $data, $options);

        return $this->transport->denormalize($result, BlogVariant::class);
    }

    /**
     * Update a blog variant
     *
     * Updates the blog variant of a language.
     *
     * PATCH /blog/variant
     *
     * @param array{
     *     language_id: int,
     *     name?: string|null,
     *     description?: string|null,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function updateVariant(array $data, ?RequestOptions $options = null): BlogVariant
    {
        $result = $this->request('PATCH', $this->path('/blog/variant'), $data, $options);

        return $this->transport->denormalize($result, BlogVariant::class);
    }

    /**
     * Clear the blog cache
     *
     * Clears the cache of the blog (everything, or specific paths depending on the input).
     *
     * DELETE /blog/cache
     *
     * @param array{
     *     type: 'all'|'template'|'paths',
     *     paths?: list<string>,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function deleteCache(array $data, ?RequestOptions $options = null): void
    {
        $this->request('DELETE', $this->path('/blog/cache'), $data, $options);
    }
}
