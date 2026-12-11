import type { ImportInput, ImportsGetLimitsResponse, SubscriberImport, UploadImportInput } from '../Dto.js';
import type { Newsletter } from '../Newsletter.js';
import type { RequestOptions } from '@hyvor/sdk-core';

/**
 * `client.newsletter(newsletterId).imports`
 */
export class ImportsResource {
    constructor(private readonly client: Newsletter) {
    }

    /**
     * Upload a subscriber import file
     *
     * Uploads a CSV file of subscribers to import. Returns the parsed fields and row count so that the fields can be mapped before starting the import.
     *
     * POST /api/console/imports/upload
     */
    async upload(data: UploadImportInput, options?: RequestOptions): Promise<SubscriberImport> {
        const result = await this.client.request('POST', this.client.path('/api/console/imports/upload'), data, options);

        return this.client.transport.denormalize<SubscriberImport>(result);
    }

    /**
     * Start a subscriber import
     *
     * Starts an import using the field mapping provided for a previously uploaded subscriber import file.
     *
     * POST /api/console/imports/{id}
     */
    async start(id: number, data: ImportInput, options?: RequestOptions): Promise<SubscriberImport> {
        const result = await this.client.request('POST', this.client.path(`/api/console/imports/${id}`), data, options);

        return this.client.transport.denormalize<SubscriberImport>(result);
    }

    /**
     * Get subscriber imports
     *
     * Get all subscriber imports of the newsletter.
     *
     * GET /api/console/imports
     */
    async list(options?: RequestOptions): Promise<SubscriberImport[]> {
        const result = await this.client.request('GET', this.client.path('/api/console/imports'), null, options);

        return this.client.transport.denormalizeList<SubscriberImport>(result);
    }

    /**
     * Get subscriber import limits
     *
     * Get whether the newsletter has reached its daily or monthly subscriber import limits.
     *
     * GET /api/console/imports/limits
     */
    async getLimits(options?: RequestOptions): Promise<ImportsGetLimitsResponse> {
        const result = await this.client.request('GET', this.client.path('/api/console/imports/limits'), null, options);

        return this.client.transport.denormalize<ImportsGetLimitsResponse>(result);
    }
}
