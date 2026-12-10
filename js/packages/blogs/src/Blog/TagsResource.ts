import type { Blog } from '../Blog.js';
import type { CreateTagInput, CreateTagVariantInput, DeleteTagVariantInput, Tag, TagsCheckSlugAvailabilityResponse, TagVariant, UpdateTagInput, UpdateTagVariantInput } from '../Dto.js';
import { buildQueryString, type RequestOptions } from '@hyvor/sdk-core';

/**
 * `client.blog(subdomain).tags`
 */
export class TagsResource {
    constructor(private readonly client: Blog) {
    }

    /**
     * List tags
     *
     * Returns the tags of the blog, optionally filtered by a search term.
     *
     * GET /tags
     */
    async list(query: { limit?: number; offset?: number; search?: string | null } = {}, options?: RequestOptions): Promise<Tag[]> {
        const result = await this.client.request('GET', this.client.path('/tags') + buildQueryString(query), null, options);

        return this.client.transport.denormalizeList<Tag>(result);
    }

    /**
     * Create a tag
     *
     * Creates a tag with a variant in the primary language.
     *
     * POST /tag
     */
    async create(data: CreateTagInput, options?: RequestOptions): Promise<Tag> {
        const result = await this.client.request('POST', this.client.path('/tag'), data, options);

        return this.client.transport.denormalize<Tag>(result);
    }

    /**
     * Delete a tag
     *
     * Deletes a tag and removes it from all posts.
     *
     * DELETE /tag/{id}
     */
    async delete(id: number, options?: RequestOptions): Promise<void> {
        await this.client.request('DELETE', this.client.path(`/tag/${id}`), null, options);
    }

    /**
     * Update a tag
     *
     * Updates the settings of a tag that are shared across all languages. Only the provided fields are updated.
     *
     * PATCH /tag/{id}
     */
    async update(id: number, data: UpdateTagInput, options?: RequestOptions): Promise<Tag> {
        const result = await this.client.request('PATCH', this.client.path(`/tag/${id}`), data, options);

        return this.client.transport.denormalize<Tag>(result);
    }

    /**
     * Check tag slug availability
     *
     * Checks whether a slug can be used by the tag.
     *
     * GET /tag/{id}/slug-available
     */
    async checkSlugAvailability(id: number, query: { slug: string }, options?: RequestOptions): Promise<TagsCheckSlugAvailabilityResponse> {
        const result = await this.client.request('GET', this.client.path(`/tag/${id}/slug-available`) + buildQueryString(query), null, options);

        return this.client.transport.denormalize<TagsCheckSlugAvailabilityResponse>(result);
    }

    /**
     * Create a tag variant
     *
     * Creates the translation (variant) of a tag for a language.
     *
     * POST /tag/{id}/variant
     */
    async createVariant(id: number, data: CreateTagVariantInput, options?: RequestOptions): Promise<TagVariant> {
        const result = await this.client.request('POST', this.client.path(`/tag/${id}/variant`), data, options);

        return this.client.transport.denormalize<TagVariant>(result);
    }

    /**
     * Delete a tag variant
     *
     * Deletes the translation (variant) of a tag for a language. The primary language variant cannot be deleted.
     *
     * DELETE /tag/{id}/variant
     */
    async deleteVariant(id: number, data: DeleteTagVariantInput, options?: RequestOptions): Promise<void> {
        await this.client.request('DELETE', this.client.path(`/tag/${id}/variant`), data, options);
    }

    /**
     * Update a tag variant
     *
     * Updates the name and description of a tag variant.
     *
     * PATCH /tag/{id}/variant
     */
    async updateVariant(id: number, data: UpdateTagVariantInput, options?: RequestOptions): Promise<TagVariant> {
        const result = await this.client.request('PATCH', this.client.path(`/tag/${id}/variant`), data, options);

        return this.client.transport.denormalize<TagVariant>(result);
    }
}
