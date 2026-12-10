import type { BulkActionSubscriberInput, CreateSubscriberInput, Subscriber, SubscribersBulkResponse } from '../Dto.js';
import type { Newsletter } from '../Newsletter.js';
import type { RequestOptions } from '@hyvor/sdk-core';

/**
 * `client.newsletter(newsletterId).subscribers`
 */
export class SubscribersResource {
    constructor(private readonly client: Newsletter) {
    }

    /**
     * Get subscribers
     *
     * Get subscribers of the newsletter, paginated and optionally filtered by status, list, or search term.
     *
     * GET /api/console/subscribers
     */
    async list(options?: RequestOptions): Promise<Subscriber[]> {
        const result = await this.client.request('GET', this.client.path('/api/console/subscribers'), null, options);

        return this.client.transport.denormalizeList<Subscriber>(result);
    }

    /**
     * Create or update a subscriber
     *
     * Creates a new subscriber, or updates the existing subscriber if one already exists with the given email.
     *
     * POST /api/console/subscribers
     */
    async create(data: CreateSubscriberInput, options?: RequestOptions): Promise<Subscriber> {
        const result = await this.client.request('POST', this.client.path('/api/console/subscribers'), data, options);

        return this.client.transport.denormalize<Subscriber>(result);
    }

    /**
     * Get a subscriber by email
     *
     * Get a subscriber of the newsletter by email address.
     *
     * GET /api/console/subscribers/email/{email}
     */
    async getByEmail(email: string, options?: RequestOptions): Promise<Subscriber> {
        const result = await this.client.request('GET', this.client.path(`/api/console/subscribers/email/${encodeURIComponent(email)}`), null, options);

        return this.client.transport.denormalize<Subscriber>(result);
    }

    /**
     * Resend opt-in confirmation email
     *
     * Resends the opt-in confirmation email to a pending subscriber.
     *
     * POST /api/console/subscribers/{id}/resend-opt-in
     */
    async resendOptIn(id: number, options?: RequestOptions): Promise<void> {
        await this.client.request('POST', this.client.path(`/api/console/subscribers/${id}/resend-opt-in`), null, options);
    }

    /**
     * Delete a subscriber
     *
     * Deletes a subscriber.
     *
     * DELETE /api/console/subscribers/{id}
     */
    async delete(id: number, options?: RequestOptions): Promise<void> {
        await this.client.request('DELETE', this.client.path(`/api/console/subscribers/${id}`), null, options);
    }

    /**
     * Bulk update subscribers
     *
     * Performs a bulk action (delete, status change, or metadata update) on a set of subscribers.
     *
     * POST /api/console/subscribers/bulk
     */
    async bulk(data: BulkActionSubscriberInput, options?: RequestOptions): Promise<SubscribersBulkResponse> {
        const result = await this.client.request('POST', this.client.path('/api/console/subscribers/bulk'), data, options);

        return this.client.transport.denormalize<SubscribersBulkResponse>(result);
    }
}
