import type { CreateDomainInput, Domain, DomainsVerifyResponse } from '../Dto.js';
import { buildQueryString, type RequestOptions, type Transport } from '@hyvor/sdk-core';

/**
 * `client.org.domains`
 */
export class DomainsResource {
    constructor(private readonly transport: Transport) {
    }

    /**
     * Get domains of the current organization
     *
     * Get sending domains registered by the current organization, ordered by domain name. Supports searching and pagination.
     *
     * GET /api/console/domains
     */
    async list(query: { limit?: number; offset?: number; search?: string | null; verified?: boolean } = {}, options?: RequestOptions): Promise<Domain[]> {
        const result = await this.transport.request('GET', '/api/console/domains' + buildQueryString(query), null, options);

        return this.transport.denormalizeList<Domain>(result);
    }

    /**
     * Create a domain
     *
     * Registers a new sending domain for the current organization. The domain must be verified before it can be used to send emails.
     *
     * POST /api/console/domains
     */
    async create(data: CreateDomainInput, options?: RequestOptions): Promise<Domain> {
        const result = await this.transport.request('POST', '/api/console/domains', data, options);

        return this.transport.denormalize<Domain>(result);
    }

    /**
     * Verify a domain
     *
     * Verifies the DNS records of a domain owned by the current organization.
     *
     * POST /api/console/domains/{id}/verify
     */
    async verify(id: number, options?: RequestOptions): Promise<DomainsVerifyResponse> {
        const result = await this.transport.request('POST', `/api/console/domains/${id}/verify`, null, options);

        return this.transport.denormalize<DomainsVerifyResponse>(result);
    }

    /**
     * Delete a domain
     *
     * Deletes a domain owned by the current organization.
     *
     * DELETE /api/console/domains/{id}
     */
    async delete(id: number, options?: RequestOptions): Promise<void> {
        await this.transport.request('DELETE', `/api/console/domains/${id}`, null, options);
    }
}
