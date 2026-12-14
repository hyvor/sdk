import type { Blog } from '../Blog.js';
import type { CreateWebhookInput, UpdateWebhookInput, Webhook, WebhookDelivery } from '../Dto.js';
import { buildQueryString, type RequestOptions } from '@hyvor/sdk-core';

/**
 * `client.blog(subdomain).webhooks`
 */
export class WebhooksResource {
    constructor(private readonly client: Blog) {
    }

    /**
     * List webhooks
     *
     * Returns the webhooks of the blog.
     *
     * GET /webhooks
     */
    async list(options?: RequestOptions): Promise<Webhook[]> {
        const result = await this.client.request('GET', this.client.path('/webhooks'), null, options);

        return this.client.transport.denormalizeList<Webhook>(result);
    }

    /**
     * Create a webhook
     *
     * Creates a webhook that is called when the selected events occur.
     *
     * POST /webhook
     */
    async create(data: CreateWebhookInput, options?: RequestOptions): Promise<Webhook> {
        const result = await this.client.request('POST', this.client.path('/webhook'), data, options);

        return this.client.transport.denormalize<Webhook>(result);
    }

    /**
     * Delete a webhook
     *
     * Deletes a webhook.
     *
     * DELETE /webhook/{id}
     */
    async delete(id: number, options?: RequestOptions): Promise<void> {
        await this.client.request('DELETE', this.client.path(`/webhook/${id}`), null, options);
    }

    /**
     * Update a webhook
     *
     * Updates a webhook.
     *
     * PATCH /webhook/{id}
     */
    async update(id: number, data: UpdateWebhookInput, options?: RequestOptions): Promise<Webhook> {
        const result = await this.client.request('PATCH', this.client.path(`/webhook/${id}`), data, options);

        return this.client.transport.denormalize<Webhook>(result);
    }

    /**
     * List webhook deliveries
     *
     * Returns the recent webhook deliveries of the blog.
     *
     * GET /webhook-deliveries
     */
    async listDeliveries(query: { webhook_id?: number | null; limit?: number; offset?: number } = {}, options?: RequestOptions): Promise<WebhookDelivery[]> {
        const result = await this.client.request('GET', this.client.path('/webhook-deliveries') + buildQueryString(query), null, options);

        return this.client.transport.denormalizeList<WebhookDelivery>(result);
    }
}
