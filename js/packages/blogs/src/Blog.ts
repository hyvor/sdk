import { ApiKeysResource } from './Blog/ApiKeysResource.js';
import { LanguagesResource } from './Blog/LanguagesResource.js';
import { MediaResource } from './Blog/MediaResource.js';
import { NavigationsResource } from './Blog/NavigationsResource.js';
import { PostsResource } from './Blog/PostsResource.js';
import { RedirectsResource } from './Blog/RedirectsResource.js';
import { RoutesResource } from './Blog/RoutesResource.js';
import { TagsResource } from './Blog/TagsResource.js';
import { UsersResource } from './Blog/UsersResource.js';
import { WebhooksResource } from './Blog/WebhooksResource.js';
import type { Blog as Blog2, BlogGetResponse, BlogVariant, CreateBlogVariantInput, DeleteBlogCacheInput, UpdateBlogInput, UpdateBlogVariantInput } from './Dto.js';
import type { RequestOptions, Transport, UploadedFile } from '@hyvor/sdk-core';

/**
 * Resource-level access to a single blog, accessible via
 * `client.blog(subdomain)`.
 *
 * Authenticated either with the client's org-level auth (a cloud API
 * key or token provider, which must have access to this blog), or
 * with a resource-level API key, passed as `apiKey`.
 */
export class Blog {
    readonly apiKeys: ApiKeysResource;
    readonly languages: LanguagesResource;
    readonly media: MediaResource;
    readonly navigations: NavigationsResource;
    readonly posts: PostsResource;
    readonly redirects: RedirectsResource;
    readonly routes: RoutesResource;
    readonly tags: TagsResource;
    readonly users: UsersResource;
    readonly webhooks: WebhooksResource;

    constructor(
        readonly transport: Transport,
        private readonly subdomain: string,
        private readonly apiKey: string | null = null,
        private readonly headers: Record<string, string> = {},
    ) {
        this.apiKeys = new ApiKeysResource(this);
        this.languages = new LanguagesResource(this);
        this.media = new MediaResource(this);
        this.navigations = new NavigationsResource(this);
        this.posts = new PostsResource(this);
        this.redirects = new RedirectsResource(this);
        this.routes = new RoutesResource(this);
        this.tags = new TagsResource(this);
        this.users = new UsersResource(this);
        this.webhooks = new WebhooksResource(this);
    }

    path(suffix: string = ''): string {
        return `/api/console/v0/blog/${encodeURIComponent(this.subdomain)}${suffix}`;
    }

    async request(method: string, path: string, jsonBody: unknown = null, options?: RequestOptions, idempotent: boolean = false): Promise<unknown> {
        return this.transport.request(method, path, jsonBody, options, this.apiKey, this.headers, idempotent);
    }

    async requestMultipart(
        method: string,
        path: string,
        fields: Record<string, string | number | boolean | null | undefined>,
        files: Record<string, UploadedFile | null | undefined>,
        options?: RequestOptions,
        idempotent: boolean = false,
    ): Promise<unknown> {
        return this.transport.requestMultipart(method, path, fields, files, options, this.apiKey, this.headers, idempotent);
    }

    /**
     * Get the blog
     *
     * Returns the blog along with its post counts, a preview of users, tags and languages, integrations, and the scopes of the current authorization.
     *
     * GET /blog
     */
    async get(options?: RequestOptions): Promise<BlogGetResponse> {
        const result = await this.request('GET', this.path('/blog'), null, options);

        return this.transport.denormalize<BlogGetResponse>(result);
    }

    /**
     * Update the blog
     *
     * Updates the blog settings. Only the provided fields are updated.
     *
     * PATCH /blog
     */
    async update(data: UpdateBlogInput, options?: RequestOptions): Promise<Blog2> {
        const result = await this.request('PATCH', this.path('/blog'), data, options);

        return this.transport.denormalize<Blog2>(result);
    }

    /**
     * Create a blog variant
     *
     * Creates the blog variant (name, description, etc.) for a language.
     *
     * POST /blog/variant
     */
    async createVariant(data: CreateBlogVariantInput, options?: RequestOptions): Promise<BlogVariant> {
        const result = await this.request('POST', this.path('/blog/variant'), data, options);

        return this.transport.denormalize<BlogVariant>(result);
    }

    /**
     * Update a blog variant
     *
     * Updates the blog variant of a language.
     *
     * PATCH /blog/variant
     */
    async updateVariant(data: UpdateBlogVariantInput, options?: RequestOptions): Promise<BlogVariant> {
        const result = await this.request('PATCH', this.path('/blog/variant'), data, options);

        return this.transport.denormalize<BlogVariant>(result);
    }

    /**
     * Clear the blog cache
     *
     * Clears the cache of the blog (everything, or specific paths depending on the input).
     *
     * DELETE /blog/cache
     */
    async deleteCache(data: DeleteBlogCacheInput, options?: RequestOptions): Promise<void> {
        await this.request('DELETE', this.path('/blog/cache'), data, options);
    }
}
