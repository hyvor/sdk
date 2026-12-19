import type { Blog } from '../Blog.js';
import type { CreatePostInput, CreatePostVariantInput, DeletePostVariantInput, Post, PostContentFormat, PostList, PostVariant, PostsCheckSlugAvailabilityResponse, PostsGetPostVariantResponse, PublishPostVariantInput, UpdatePostAuthorsInput, UpdatePostInput, UpdatePostTagsInput, UpdatePostVariantInput } from '../Dto.js';
import { type RequestOptions, buildQueryString } from '@hyvor/sdk-core';

/**
 * `client.blog(subdomain).posts`
 */
export class PostsResource {
    constructor(private readonly client: Blog) {
    }

    /**
     * List posts
     *
     * Returns the posts of the blog (not pages), filtered and paginated by the given parameters.
     *
     * GET /posts
     */
    async list(query: { status?: 'featured' | 'published' | 'draft' | 'scheduled' | null; author_id?: number | null; tag_id?: number | null; start_timestamp?: number | null; end_timestamp?: number | null; search?: string | null; language_id?: number | null; limit?: number; offset?: number } = {}, options?: RequestOptions): Promise<PostList[]> {
        const result = await this.client.request('GET', this.client.path('/posts') + buildQueryString(query), null, options);

        return this.client.transport.denormalizeList<PostList>(result);
    }

    /**
     * List pages
     *
     * Returns the pages (posts marked as pages) of the blog.
     *
     * GET /pages
     */
    async listPages(options?: RequestOptions): Promise<PostList[]> {
        const result = await this.client.request('GET', this.client.path('/pages'), null, options);

        return this.client.transport.denormalizeList<PostList>(result);
    }

    /**
     * Create a post
     *
     * Creates a new post or page with a variant in the primary language.
     *
     * POST /post
     */
    async create(data: CreatePostInput, options?: RequestOptions): Promise<Post> {
        const result = await this.client.request('POST', this.client.path('/post'), data, options);

        return this.client.transport.denormalize<Post>(result);
    }

    /**
     * Delete a post
     *
     * Permanently deletes a post and all of its variants.
     *
     * DELETE /post/{id}
     */
    async delete(id: number, options?: RequestOptions): Promise<void> {
        await this.client.request('DELETE', this.client.path(`/post/${id}`), null, options);
    }

    /**
     * Update a post
     *
     * Updates the settings of a post that are shared across all languages.
     *
     * PATCH /post/{id}
     */
    async update(id: number, data: UpdatePostInput, options?: RequestOptions): Promise<Post> {
        const result = await this.client.request('PATCH', this.client.path(`/post/${id}`), data, options);

        return this.client.transport.denormalize<Post>(result);
    }

    /**
     * Get a post variant
     *
     * Returns a post variant with its working (draft) content in the requested format. Pass the returned `document.version` as `base_version` when updating to detect conflicts.
     *
     * GET /post/{id}/variant
     */
    async getPostVariant(id: number, query: { language_id?: number | null; format?: PostContentFormat } = {}, options?: RequestOptions): Promise<PostsGetPostVariantResponse> {
        const result = await this.client.request('GET', this.client.path(`/post/${id}/variant`) + buildQueryString(query), null, options);

        return this.client.transport.denormalize<PostsGetPostVariantResponse>(result);
    }

    /**
     * Create a post variant
     *
     * Creates the translation (variant) of a post for a language.
     *
     * POST /post/{id}/variant
     */
    async createVariant(id: number, data: CreatePostVariantInput, options?: RequestOptions): Promise<PostVariant> {
        const result = await this.client.request('POST', this.client.path(`/post/${id}/variant`), data, options);

        return this.client.transport.denormalize<PostVariant>(result);
    }

    /**
     * Delete a post variant
     *
     * Deletes the translation (variant) of a post for a language.
     *
     * DELETE /post/{id}/variant
     */
    async deleteVariant(id: number, data: DeletePostVariantInput, options?: RequestOptions): Promise<void> {
        await this.client.request('DELETE', this.client.path(`/post/${id}/variant`), data, options);
    }

    /**
     * Update a post variant
     *
     * Updates the draft content or settings of a post variant. Only the provided fields are updated. `content` replaces the whole draft document (it is not published). If `base_version` is set and the document has changed since, the request fails with 409 and nothing is updated.
     *
     * PATCH /post/{id}/variant
     */
    async updateVariant(id: number, data: UpdatePostVariantInput, options?: RequestOptions): Promise<PostVariant> {
        const result = await this.client.request('PATCH', this.client.path(`/post/${id}/variant`), data, options);

        return this.client.transport.denormalize<PostVariant>(result);
    }

    /**
     * Publish a post variant
     *
     * Publishes a post variant now, or schedules it for a future time.
     *
     * POST /post/{id}/variant/publish
     */
    async publishVariant(id: number, data: PublishPostVariantInput, options?: RequestOptions): Promise<PostVariant> {
        const result = await this.client.request('POST', this.client.path(`/post/${id}/variant/publish`), data, options);

        return this.client.transport.denormalize<PostVariant>(result);
    }

    /**
     * Update the published content of a variant
     *
     * Copies the latest saved (draft) content of a published variant to its live content.
     *
     * POST /post/{id}/variant/update-content
     */
    async updatePublishedVariantContent(id: number, data: PublishPostVariantInput, options?: RequestOptions): Promise<PostVariant> {
        const result = await this.client.request('POST', this.client.path(`/post/${id}/variant/update-content`), data, options);

        return this.client.transport.denormalize<PostVariant>(result);
    }

    /**
     * Unpublish a post variant
     *
     * Reverts a published (or scheduled) post variant to a draft.
     *
     * POST /post/{id}/variant/unpublish
     */
    async unpublishVariant(id: number, data: PublishPostVariantInput, options?: RequestOptions): Promise<PostVariant> {
        const result = await this.client.request('POST', this.client.path(`/post/${id}/variant/unpublish`), data, options);

        return this.client.transport.denormalize<PostVariant>(result);
    }

    /**
     * Update the tags of a post
     *
     * Replaces the tags of a post with the given list of tag IDs.
     *
     * PATCH /post/{id}/tags
     */
    async updateTags(id: number, data: UpdatePostTagsInput, options?: RequestOptions): Promise<void> {
        await this.client.request('PATCH', this.client.path(`/post/${id}/tags`), data, options);
    }

    /**
     * Update the authors of a post
     *
     * Replaces the authors of a post with the given list of user IDs.
     *
     * PATCH /post/{id}/authors
     */
    async updateAuthors(id: number, data: UpdatePostAuthorsInput, options?: RequestOptions): Promise<void> {
        await this.client.request('PATCH', this.client.path(`/post/${id}/authors`), data, options);
    }

    /**
     * Check post slug availability
     *
     * Checks whether a slug can be used by the post.
     *
     * GET /post/{id}/slug-available
     */
    async checkSlugAvailability(id: number, query: { language_id: number; slug: string }, options?: RequestOptions): Promise<PostsCheckSlugAvailabilityResponse> {
        const result = await this.client.request('GET', this.client.path(`/post/${id}/slug-available`) + buildQueryString(query), null, options);

        return this.client.transport.denormalize<PostsCheckSlugAvailabilityResponse>(result);
    }

    /**
     * Clone a post
     *
     * Creates a copy of a post with all of its variants as drafts.
     *
     * POST /post/{id}/clone
     */
    async clone(id: number, options?: RequestOptions): Promise<Post> {
        const result = await this.client.request('POST', this.client.path(`/post/${id}/clone`), null, options);

        return this.client.transport.denormalize<Post>(result);
    }
}
