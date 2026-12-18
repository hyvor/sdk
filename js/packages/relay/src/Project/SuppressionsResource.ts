import type { Suppression, SuppressionReason } from '../Dto.js';
import type { Project } from '../Project.js';
import { type RequestOptions, buildQueryString } from '@hyvor/sdk-core';

/**
 * `client.project(apiKey).suppressions`
 */
export class SuppressionsResource {
    constructor(private readonly client: Project) {
    }

    /**
     * Get all suppressions
     *
     * Returns suppressed email addresses for the project.
     *
     * GET /api/console/suppressions
     */
    async list(query: { limit?: number; offset?: number; email?: string | null; reason?: SuppressionReason | null } = {}, options?: RequestOptions): Promise<Suppression[]> {
        const result = await this.client.request('GET', this.client.path('/api/console/suppressions') + buildQueryString(query), null, options);

        return this.client.transport.denormalizeList<Suppression>(result);
    }

    /**
     * Delete a suppression
     *
     * Removes an email address from the project suppressions list.
     *
     * DELETE /api/console/suppressions/{id}
     */
    async delete(id: number, options?: RequestOptions): Promise<void> {
        await this.client.request('DELETE', this.client.path(`/api/console/suppressions/${id}`), null, options);
    }
}
