import type { AnalyticsStatsResponse } from '../Dto.js';
import type { Project } from '../Project.js';
import { buildQueryString, type RequestOptions } from '@hyvor/sdk-core';

/**
 * `client.project(projectId).analytics`
 */
export class AnalyticsResource {
    constructor(private readonly client: Project) {
    }

    /**
     * Get analytics stats
     *
     * Returns the total sends count, bounce rate, and complaint rate for the specified period.
     *
     * GET /api/console/analytics/stats
     */
    async stats(query: { period?: '30d' | '7d' | '24h' } = {}, options?: RequestOptions): Promise<AnalyticsStatsResponse> {
        const result = await this.client.request('GET', this.client.path('/api/console/analytics/stats') + buildQueryString(query), null, options);

        return this.client.transport.denormalize<AnalyticsStatsResponse>(result);
    }

    /**
     * Get sends chart data
     *
     * Returns daily send counts (total, bounced, complained, accepted, queued) for the last 30 days.
     *
     * GET /api/console/analytics/sends/chart
     */
    async sendsChart(options?: RequestOptions): Promise<unknown> {
        return await this.client.request('GET', this.client.path('/api/console/analytics/sends/chart'), null, options);
    }
}
