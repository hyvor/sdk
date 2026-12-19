import type { Issue, IssueStatus, IssuesGetReportResponse, IssuesGetTestDataResponse, IssuesPreviewResponse, IssuesSendTestResponse, IssuesStats, Send, SendTestInput, UpdateIssueInput } from '../Dto.js';
import type { Newsletter } from '../Newsletter.js';
import { type RequestOptions, buildQueryString } from '@hyvor/sdk-core';

/**
 * `client.newsletter(newsletterId).issues`
 */
export class IssuesResource {
    constructor(private readonly client: Newsletter) {
    }

    /**
     * Get issues
     *
     * Get issues of the newsletter, paginated and ordered by most recently created. Can be filtered by status and searched by subject. Includes delivery stats.
     *
     * GET /api/console/issues
     */
    async list(query: { limit?: number; offset?: number; status?: IssueStatus | null; search?: string | null } = {}, options?: RequestOptions): Promise<Issue[]> {
        const result = await this.client.request('GET', this.client.path('/api/console/issues') + buildQueryString(query), null, options);

        return this.client.transport.denormalizeList<Issue>(result);
    }

    /**
     * Create an issue
     *
     * Creates a new draft issue for the newsletter.
     *
     * POST /api/console/issues
     */
    async create(options?: RequestOptions): Promise<Issue> {
        const result = await this.client.request('POST', this.client.path('/api/console/issues'), null, options);

        return this.client.transport.denormalize<Issue>(result);
    }

    /**
     * Get issue stats
     *
     * Get the number of issues by status.
     *
     * GET /api/console/issues/stats
     */
    async stats(options?: RequestOptions): Promise<IssuesStats> {
        const result = await this.client.request('GET', this.client.path('/api/console/issues/stats'), null, options);

        return this.client.transport.denormalize<IssuesStats>(result);
    }

    /**
     * Get an issue
     *
     * Get an issue by ID.
     *
     * GET /api/console/issues/{id}
     */
    async get(id: number, options?: RequestOptions): Promise<Issue> {
        const result = await this.client.request('GET', this.client.path(`/api/console/issues/${id}`), null, options);

        return this.client.transport.denormalize<Issue>(result);
    }

    /**
     * Delete an issue
     *
     * Deletes a draft issue. Issues that are not in draft status cannot be deleted.
     *
     * DELETE /api/console/issues/{id}
     */
    async delete(id: number, options?: RequestOptions): Promise<void> {
        await this.client.request('DELETE', this.client.path(`/api/console/issues/${id}`), null, options);
    }

    /**
     * Update an issue
     *
     * Updates a draft issue: its subject, content, sending profile, or lists.
     *
     * PATCH /api/console/issues/{id}
     */
    async update(id: number, data: UpdateIssueInput, options?: RequestOptions): Promise<Issue> {
        const result = await this.client.request('PATCH', this.client.path(`/api/console/issues/${id}`), data, options);

        return this.client.transport.denormalize<Issue>(result);
    }

    /**
     * Send an issue
     *
     * Sends a draft issue to its subscribers. Validates the issue, license, and monthly email limits before queuing the send.
     *
     * POST /api/console/issues/{id}/send
     */
    async send(id: number, options?: RequestOptions): Promise<Issue> {
        const result = await this.client.request('POST', this.client.path(`/api/console/issues/${id}/send`), null, options);

        return this.client.transport.denormalize<Issue>(result);
    }

    /**
     * Get issue test data
     *
     * Get data useful for sending a test email of an issue: verified domains, and suggested and previously used test email addresses.
     *
     * GET /api/console/issues/{id}/test
     */
    async getTestData(id: number, options?: RequestOptions): Promise<IssuesGetTestDataResponse> {
        const result = await this.client.request('GET', this.client.path(`/api/console/issues/${id}/test`), null, options);

        return this.client.transport.denormalize<IssuesGetTestDataResponse>(result);
    }

    /**
     * Send a test issue email
     *
     * Sends a test email of a draft issue to the given email addresses. Test emails can only be sent to verified domains or emails of newsletter users.
     *
     * POST /api/console/issues/{id}/test
     */
    async sendTest(id: number, data: SendTestInput, options?: RequestOptions): Promise<IssuesSendTestResponse> {
        const result = await this.client.request('POST', this.client.path(`/api/console/issues/${id}/test`), data, options);

        return this.client.transport.denormalize<IssuesSendTestResponse>(result);
    }

    /**
     * Preview an issue
     *
     * Renders the HTML preview of an issue, and returns the number of subscribers it would be sendable to.
     *
     * GET /api/console/issues/{id}/preview
     */
    async preview(id: number, options?: RequestOptions): Promise<IssuesPreviewResponse> {
        const result = await this.client.request('GET', this.client.path(`/api/console/issues/${id}/preview`), null, options);

        return this.client.transport.denormalize<IssuesPreviewResponse>(result);
    }

    /**
     * Get issue sending progress
     *
     * Get the sending progress of an issue that is currently being sent.
     *
     * GET /api/console/issues/{id}/progress
     */
    async getProgress(id: number, options?: RequestOptions): Promise<void> {
        await this.client.request('GET', this.client.path(`/api/console/issues/${id}/progress`), null, options);
    }

    /**
     * Get issue sends
     *
     * Get individual sends of an issue, paginated and optionally filtered by search term or send type.
     *
     * GET /api/console/issues/{id}/sends
     */
    async listSends(id: number, options?: RequestOptions): Promise<Send[]> {
        const result = await this.client.request('GET', this.client.path(`/api/console/issues/${id}/sends`), null, options);

        return this.client.transport.denormalizeList<Send>(result);
    }

    /**
     * Get issue report
     *
     * Get the delivery, open, click, bounce, and complaint counts of an issue.
     *
     * GET /api/console/issues/{id}/report
     */
    async getReport(id: number, options?: RequestOptions): Promise<IssuesGetReportResponse> {
        const result = await this.client.request('GET', this.client.path(`/api/console/issues/${id}/report`), null, options);

        return this.client.transport.denormalize<IssuesGetReportResponse>(result);
    }
}
