import type { RetrySendInput, Send, SendContent, SendEmailInput, SendRecipientStatus, SendsRetryResponse, SendsSendResponse } from '../Dto.js';
import type { Project } from '../Project.js';
import { type RequestOptions, buildQueryString } from '@hyvor/sdk-core';

/**
 * `client.project(apiKey).sends`
 */
export class SendsResource {
    constructor(private readonly client: Project) {
    }

    /**
     * Get all sends
     *
     * Returns a paginated list of emails sent from the project.
     *
     * GET /api/console/sends
     */
    async list(query: { limit?: number; before_id?: number | null; status?: SendRecipientStatus | null; from?: string | null; to?: string | null; subject?: string | null; date_from?: string | null; date_to?: string | null } = {}, options?: RequestOptions): Promise<Send[]> {
        const result = await this.client.request('GET', this.client.path('/api/console/sends') + buildQueryString(query), null, options);

        return this.client.transport.denormalizeList<Send>(result);
    }

    /**
     * Send an email
     *
     * Sends an email from the project. Supports To, Cc, Bcc, attachments, and custom headers.
     *
     * POST /api/console/sends
     */
    async send(data: SendEmailInput, options?: RequestOptions): Promise<SendsSendResponse> {
        const result = await this.client.request('POST', this.client.path('/api/console/sends'), data, options, true);

        return this.client.transport.denormalize<SendsSendResponse>(result);
    }

    /**
     * Get a send by ID
     *
     * Returns a single send including its recipients, attempts, and feedback.
     *
     * GET /api/console/sends/{id}
     */
    async get(id: number, options?: RequestOptions): Promise<Send> {
        const result = await this.client.request('GET', this.client.path(`/api/console/sends/${id}`), null, options);

        return this.client.transport.denormalize<Send>(result);
    }

    /**
     * Retry a failed send
     *
     * Retries sending to failed recipients of a send. Already queued sends are rescheduled to now.
     *
     * POST /api/console/sends/{id}/retry
     */
    async retry(id: number, data: RetrySendInput, options?: RequestOptions): Promise<SendsRetryResponse> {
        const result = await this.client.request('POST', this.client.path(`/api/console/sends/${id}/retry`), data, options);

        return this.client.transport.denormalize<SendsRetryResponse>(result);
    }

    /**
     * Get a send by UUID
     *
     * Returns a single send by its public UUID.
     *
     * GET /api/console/sends/uuid/{uuid}
     */
    async getByUuid(uuid: string, options?: RequestOptions): Promise<Send> {
        const result = await this.client.request('GET', this.client.path(`/api/console/sends/uuid/${encodeURIComponent(uuid)}`), null, options);

        return this.client.transport.denormalize<Send>(result);
    }

    /**
     * Get send content by UUID
     *
     * Returns the stored content (HTML, text, headers, and raw) of a send by its UUID.
     *
     * GET /api/console/sends/uuid/{uuid}/content
     */
    async getContent(uuid: string, options?: RequestOptions): Promise<SendContent> {
        const result = await this.client.request('GET', this.client.path(`/api/console/sends/uuid/${encodeURIComponent(uuid)}/content`), null, options);

        return this.client.transport.denormalize<SendContent>(result);
    }
}
