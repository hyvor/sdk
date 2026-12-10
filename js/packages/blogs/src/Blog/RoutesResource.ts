import type { Blog } from '../Blog.js';
import type { CreateRouteInput, Route, UpdateRouteInput } from '../Dto.js';
import type { RequestOptions } from '@hyvor/sdk-core';

/**
 * `client.blog(subdomain).routes`
 */
export class RoutesResource {
    constructor(private readonly client: Blog) {
    }

    /**
     * List routes
     *
     * Returns the custom routes of the blog.
     *
     * GET /routes
     */
    async list(options?: RequestOptions): Promise<Route[]> {
        const result = await this.client.request('GET', this.client.path('/routes'), null, options);

        return this.client.transport.denormalizeList<Route>(result);
    }

    /**
     * Create a route
     *
     * Creates a custom route that maps a path to a template.
     *
     * POST /route
     */
    async create(data: CreateRouteInput, options?: RequestOptions): Promise<Route> {
        const result = await this.client.request('POST', this.client.path('/route'), data, options);

        return this.client.transport.denormalize<Route>(result);
    }

    /**
     * Delete a route
     *
     * Deletes a custom route.
     *
     * DELETE /route/{id}
     */
    async delete(id: number, options?: RequestOptions): Promise<void> {
        await this.client.request('DELETE', this.client.path(`/route/${id}`), null, options);
    }

    /**
     * Update a route
     *
     * Updates a custom route.
     *
     * PATCH /route/{id}
     */
    async update(id: number, data: UpdateRouteInput, options?: RequestOptions): Promise<Route> {
        const result = await this.client.request('PATCH', this.client.path(`/route/${id}`), data, options);

        return this.client.transport.denormalize<Route>(result);
    }
}
