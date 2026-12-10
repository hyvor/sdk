import type { CreateNewsletterInput, Newsletter } from '../Dto.js';
import type { RequestOptions, Transport } from '@hyvor/sdk-core';

/**
 * `client.org.newsletters`
 */
export class NewslettersResource {
    constructor(private readonly transport: Transport) {
    }

    /**
     * Create a newsletter
     *
     * Creates a new newsletter in the current organization.
     *
     * POST /api/console/newsletters
     */
    async create(data: CreateNewsletterInput, options?: RequestOptions): Promise<Newsletter> {
        const result = await this.transport.request('POST', '/api/console/newsletters', data, options);

        return this.transport.denormalize<Newsletter>(result);
    }
}
