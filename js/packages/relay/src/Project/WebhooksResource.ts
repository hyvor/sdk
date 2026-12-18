import type { CreateWebhookInput, UpdateWebhookInput, Webhook, WebhookDelivery } from '../Dto.js';
import type { Project } from '../Project.js';
import { type RequestOptions, buildQueryString } from '@hyvor/sdk-core';

/**
 * `client.project(apiKey).webhooks`
 */
export class WebhooksResource {
    constructor(private readonly client: Project) {
    }

    /**
     * Get all webhooks
     *
     * Returns all webhooks configured for the project, including their secrets.
     *
     * GET /api/console/webhooks
     */
    async list(options?: RequestOptions): Promise<Webhook[]> {
        const result = await this.client.request('GET', this.client.path('/api/console/webhooks'), null, options);

        return this.client.transport.denormalizeList<Webhook>(result);
    }

    /**
     * Create a webhook
     *
     * Creates a new webhook for the project and returns its signing secret.
     *
     * POST /api/console/webhooks
     */
    async create(data: CreateWebhookInput, options?: RequestOptions): Promise<Webhook> {
        const result = await this.client.request('POST', this.client.path('/api/console/webhooks'), data, options);

        return this.client.transport.denormalize<Webhook>(result);
    }

    /**
     * Delete a webhook
     *
     * Permanently deletes a webhook.
     *
     * DELETE /api/console/webhooks/{id}
     */
    async delete(id: number, options?: RequestOptions): Promise<void> {
        await this.client.request('DELETE', this.client.path(`/api/console/webhooks/${id}`), null, options);
    }

    /**
     * Update a webhook
     *
     * Updates the URL, description, or events of a webhook.
     *
     * PATCH /api/console/webhooks/{id}
     */
    async update(id: number, data: UpdateWebhookInput, options?: RequestOptions): Promise<Webhook> {
        const result = await this.client.request('PATCH', this.client.path(`/api/console/webhooks/${id}`), data, options);

        return this.client.transport.denormalize<Webhook>(result);
    }

    /**
     * Get webhook deliveries
     *
     * Returns delivery attempts for webhooks of the project.
     *
     * GET /api/console/webhooks/deliveries
     */
    async listDeliveries(query: { webhook_id?: number | null } = {}, options?: RequestOptions): Promise<WebhookDelivery[]> {
        const result = await this.client.request('GET', this.client.path('/api/console/webhooks/deliveries') + buildQueryString(query), null, options);

        return this.client.transport.denormalizeList<WebhookDelivery>(result);
    }
}
