import type { BlogsCreateResponse, CreateBlogInput } from '../Dto.js';
import type { RequestOptions, Transport } from '@hyvor/sdk-core';

/**
 * `client.org.blogs`
 */
export class BlogsResource {
    constructor(private readonly transport: Transport) {
    }

    /**
     * Create a blog
     *
     * Creates a new blog for the current organization.
     *
     * POST /api/console/v0/blog
     */
    async create(data: CreateBlogInput, options?: RequestOptions): Promise<BlogsCreateResponse> {
        const result = await this.transport.request('POST', '/api/console/v0/blog', data, options);

        return this.transport.denormalize<BlogsCreateResponse>(result);
    }
}
