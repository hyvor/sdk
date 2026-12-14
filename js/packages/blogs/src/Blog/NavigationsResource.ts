import type { Blog } from '../Blog.js';
import type { CreateNavigationInput, CreateNavigationVariantInput, DeleteNavigationVariantInput, Navigation, NavigationVariant, SortNavigationsInput, UpdateNavigationInput, UpdateNavigationVariantInput } from '../Dto.js';
import type { RequestOptions } from '@hyvor/sdk-core';

/**
 * `client.blog(subdomain).navigations`
 */
export class NavigationsResource {
    constructor(private readonly client: Blog) {
    }

    /**
     * List navigations
     *
     * Returns the navigation items of the blog.
     *
     * GET /navigations
     */
    async list(options?: RequestOptions): Promise<Navigation[]> {
        const result = await this.client.request('GET', this.client.path('/navigations'), null, options);

        return this.client.transport.denormalizeList<Navigation>(result);
    }

    /**
     * Sort navigations
     *
     * Sets the order of navigation items using the given list of navigation IDs.
     *
     * PATCH /navigations/sort
     */
    async sort(data: SortNavigationsInput, options?: RequestOptions): Promise<void> {
        await this.client.request('PATCH', this.client.path('/navigations/sort'), data, options);
    }

    /**
     * Create a navigation
     *
     * Creates a navigation item.
     *
     * POST /navigation
     */
    async create(data: CreateNavigationInput, options?: RequestOptions): Promise<Navigation> {
        const result = await this.client.request('POST', this.client.path('/navigation'), data, options);

        return this.client.transport.denormalize<Navigation>(result);
    }

    /**
     * Delete a navigation
     *
     * Deletes a navigation item and its variants.
     *
     * DELETE /navigation/{id}
     */
    async delete(id: number, options?: RequestOptions): Promise<void> {
        await this.client.request('DELETE', this.client.path(`/navigation/${id}`), null, options);
    }

    /**
     * Update a navigation
     *
     * Updates a navigation item.
     *
     * PATCH /navigation/{id}
     */
    async update(id: number, data: UpdateNavigationInput, options?: RequestOptions): Promise<Navigation> {
        const result = await this.client.request('PATCH', this.client.path(`/navigation/${id}`), data, options);

        return this.client.transport.denormalize<Navigation>(result);
    }

    /**
     * Create a navigation variant
     *
     * Creates the translation (variant) of a navigation item for a language.
     *
     * POST /navigation/{id}/variant
     */
    async createVariant(id: number, data: CreateNavigationVariantInput, options?: RequestOptions): Promise<NavigationVariant> {
        const result = await this.client.request('POST', this.client.path(`/navigation/${id}/variant`), data, options);

        return this.client.transport.denormalize<NavigationVariant>(result);
    }

    /**
     * Delete a navigation variant
     *
     * Deletes the translation (variant) of a navigation item for a language.
     *
     * DELETE /navigation/{id}/variant
     */
    async deleteVariant(id: number, data: DeleteNavigationVariantInput, options?: RequestOptions): Promise<void> {
        await this.client.request('DELETE', this.client.path(`/navigation/${id}/variant`), data, options);
    }

    /**
     * Update a navigation variant
     *
     * Updates the translation (variant) of a navigation item for a language.
     *
     * PATCH /navigation/{id}/variant
     */
    async updateVariant(id: number, data: UpdateNavigationVariantInput, options?: RequestOptions): Promise<NavigationVariant> {
        const result = await this.client.request('PATCH', this.client.path(`/navigation/${id}/variant`), data, options);

        return this.client.transport.denormalize<NavigationVariant>(result);
    }
}
