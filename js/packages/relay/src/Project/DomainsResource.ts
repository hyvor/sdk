import type { Domain, DomainCreateInput, DomainIdOrDomainInput } from '../Dto.js';
import type { Project } from '../Project.js';
import { buildQueryString, type RequestOptions } from '@hyvor/sdk-core';

/**
 * `client.project(apiKey).domains`
 */
export class DomainsResource {
    constructor(private readonly client: Project) {
    }

    /**
     * Get all domains
     *
     * Returns all domains registered for the project.
     *
     * GET /api/console/domains
     */
    async list(query: { limit?: number; offset?: number; search?: string | null } = {}, options?: RequestOptions): Promise<Domain[]> {
        const result = await this.client.request('GET', this.client.path('/api/console/domains') + buildQueryString(query), null, options);

        return this.client.transport.denormalizeList<Domain>(result);
    }

    /**
     * Create a domain
     *
     * Registers a new domain for the project. Generates DKIM keys by default unless a custom private key is provided.
     *
     * POST /api/console/domains
     */
    async create(data: DomainCreateInput, options?: RequestOptions): Promise<Domain> {
        const result = await this.client.request('POST', this.client.path('/api/console/domains'), data, options);

        return this.client.transport.denormalize<Domain>(result);
    }

    /**
     * Delete a domain
     *
     * Permanently deletes a domain from the project.
     *
     * DELETE /api/console/domains
     */
    async delete(data: DomainIdOrDomainInput, options?: RequestOptions): Promise<void> {
        await this.client.request('DELETE', this.client.path('/api/console/domains'), data, options);
    }

    /**
     * Verify a domain
     *
     * Verifies the DKIM DNS records of a pending domain and updates its status.
     *
     * POST /api/console/domains/verify
     */
    async verify(data: DomainIdOrDomainInput, options?: RequestOptions): Promise<Domain> {
        const result = await this.client.request('POST', this.client.path('/api/console/domains/verify'), data, options);

        return this.client.transport.denormalize<Domain>(result);
    }

    /**
     * Get a domain by ID or name
     *
     * Returns a single domain identified by its ID or domain name.
     *
     * GET /api/console/domains/by
     */
    async get(query: { id?: number | null; domain?: string | null } = {}, options?: RequestOptions): Promise<Domain> {
        const result = await this.client.request('GET', this.client.path('/api/console/domains/by') + buildQueryString(query), null, options);

        return this.client.transport.denormalize<Domain>(result);
    }
}
