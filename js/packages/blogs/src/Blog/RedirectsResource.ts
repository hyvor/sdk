import type { Blog } from '../Blog.js';
import type { CreateRedirectInput, Redirect, UpdateRedirectInput } from '../Dto.js';
import { buildQueryString, type RequestOptions } from '@hyvor/sdk-core';

/**
 * `client.blog(subdomain).redirects`
 */
export class RedirectsResource {
    constructor(private readonly client: Blog) {
    }

    /**
     * List redirects
     *
     * Returns the redirects of the blog.
     *
     * GET /redirects
     */
    async list(query: { search?: string | null; limit?: number; offset?: number } = {}, options?: RequestOptions): Promise<Redirect[]> {
        const result = await this.client.request('GET', this.client.path('/redirects') + buildQueryString(query), null, options);

        return this.client.transport.denormalizeList<Redirect>(result);
    }

    /**
     * Create a redirect
     *
     * Creates a redirect from one path to another.
     *
     * POST /redirect
     */
    async create(data: CreateRedirectInput, options?: RequestOptions): Promise<Redirect> {
        const result = await this.client.request('POST', this.client.path('/redirect'), data, options);

        return this.client.transport.denormalize<Redirect>(result);
    }

    /**
     * Delete a redirect
     *
     * Deletes a redirect.
     *
     * DELETE /redirect/{id}
     */
    async delete(id: number, options?: RequestOptions): Promise<void> {
        await this.client.request('DELETE', this.client.path(`/redirect/${id}`), null, options);
    }

    /**
     * Update a redirect
     *
     * Updates a redirect.
     *
     * PATCH /redirect/{id}
     */
    async update(id: number, data: UpdateRedirectInput, options?: RequestOptions): Promise<Redirect> {
        const result = await this.client.request('PATCH', this.client.path(`/redirect/${id}`), data, options);

        return this.client.transport.denormalize<Redirect>(result);
    }
}
