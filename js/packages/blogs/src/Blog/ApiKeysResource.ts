import type { Blog } from '../Blog.js';
import type { ApiKey, CreateApiKeyInput } from '../Dto.js';
import type { RequestOptions } from '@hyvor/sdk-core';

/**
 * `client.blog(subdomain).apiKeys`
 */
export class ApiKeysResource {
    constructor(private readonly client: Blog) {
    }

    /**
     * List API keys
     *
     * Returns all API keys of the blog.
     *
     * GET /api-keys
     */
    async list(options?: RequestOptions): Promise<ApiKey[]> {
        const result = await this.client.request('GET', this.client.path('/api-keys'), null, options);

        return this.client.transport.denormalizeList<ApiKey>(result);
    }

    /**
     * Create an API key
     *
     * Creates a new API key. `console` keys are granted all Console API scopes; `delivery` keys are for the Delivery API.
     *
     * POST /api-key
     */
    async create(data: CreateApiKeyInput, options?: RequestOptions): Promise<ApiKey> {
        const result = await this.client.request('POST', this.client.path('/api-key'), data, options);

        return this.client.transport.denormalize<ApiKey>(result);
    }

    /**
     * Delete an API key
     *
     * Permanently deletes an API key.
     *
     * DELETE /api-key/{id}
     */
    async delete(id: number, options?: RequestOptions): Promise<void> {
        await this.client.request('DELETE', this.client.path(`/api-key/${id}`), null, options);
    }

    /**
     * Regenerate an API key
     *
     * Generates a new key value for an API key. The previous value stops working immediately.
     *
     * PATCH /api-key/{id}
     */
    async regenerate(id: number, options?: RequestOptions): Promise<ApiKey> {
        const result = await this.client.request('PATCH', this.client.path(`/api-key/${id}`), null, options);

        return this.client.transport.denormalize<ApiKey>(result);
    }
}
