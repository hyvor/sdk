import type { ApiKey, CreateApiKeyInput, UpdateApiKeyInput } from '../Dto.js';
import type { Newsletter } from '../Newsletter.js';
import type { RequestOptions } from '@hyvor/sdk-core';

/**
 * `client.newsletter(newsletterId).apiKeys`
 */
export class ApiKeysResource {
    constructor(private readonly client: Newsletter) {
    }

    /**
     * Get all API keys for a newsletter
     *
     * Returns all API keys of the newsletter. The raw key is not returned; only its metadata is.
     *
     * GET /api/console/api-keys
     */
    async list(options?: RequestOptions): Promise<ApiKey[]> {
        const result = await this.client.request('GET', this.client.path('/api/console/api-keys'), null, options);

        return this.client.transport.denormalizeList<ApiKey>(result);
    }

    /**
     * Create a new API key
     *
     * Creates a new API key for the specified newsletter. The API key will be returned in the response, and it is important to store it securely as it will not be retrievable again.
     *
     * POST /api/console/api-keys
     */
    async create(data: CreateApiKeyInput, options?: RequestOptions): Promise<ApiKey> {
        const result = await this.client.request('POST', this.client.path('/api/console/api-keys'), data, options);

        return this.client.transport.denormalize<ApiKey>(result);
    }

    /**
     * Regenerate an API key
     *
     * Regenerates the raw key of an API key. The previous key is invalidated immediately, and the new raw key is returned once.
     *
     * POST /api/console/api-keys/{id}
     */
    async regenerate(id: number, options?: RequestOptions): Promise<ApiKey> {
        const result = await this.client.request('POST', this.client.path(`/api/console/api-keys/${id}`), null, options);

        return this.client.transport.denormalize<ApiKey>(result);
    }

    /**
     * Delete an API key
     *
     * Permanently deletes an API key. Requests made with the deleted key will be rejected immediately.
     *
     * DELETE /api/console/api-keys/{id}
     */
    async delete(id: number, options?: RequestOptions): Promise<void> {
        await this.client.request('DELETE', this.client.path(`/api/console/api-keys/${id}`), null, options);
    }

    /**
     * Update an API key
     *
     * Updates the name, scopes, or enabled status of an API key.
     *
     * PATCH /api/console/api-keys/{id}
     */
    async update(id: number, data: UpdateApiKeyInput, options?: RequestOptions): Promise<ApiKey> {
        const result = await this.client.request('PATCH', this.client.path(`/api/console/api-keys/${id}`), data, options);

        return this.client.transport.denormalize<ApiKey>(result);
    }
}
