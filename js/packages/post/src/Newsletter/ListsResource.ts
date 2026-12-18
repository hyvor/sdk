import type { CreateListInput, ListObject, UpdateListInput } from '../Dto.js';
import type { Newsletter } from '../Newsletter.js';
import type { RequestOptions } from '@hyvor/sdk-core';

/**
 * `client.newsletter(newsletterId).lists`
 */
export class ListsResource {
    constructor(private readonly client: Newsletter) {
    }

    /**
     * Create a list
     *
     * Creates a new subscriber list for the newsletter.
     *
     * POST /api/console/lists
     */
    async create(data: CreateListInput, options?: RequestOptions): Promise<ListObject> {
        const result = await this.client.request('POST', this.client.path('/api/console/lists'), data, options);

        return this.client.transport.denormalize<ListObject>(result);
    }

    /**
     * Delete a list
     *
     * Deletes a subscriber list. Subscribers on the list are not deleted, only unlinked from it.
     *
     * DELETE /api/console/lists/{id}
     */
    async delete(id: number, options?: RequestOptions): Promise<void> {
        await this.client.request('DELETE', this.client.path(`/api/console/lists/${id}`), null, options);
    }

    /**
     * Update a list
     *
     * Updates the name or description of a subscriber list.
     *
     * PATCH /api/console/lists/{id}
     */
    async update(id: number, data: UpdateListInput, options?: RequestOptions): Promise<ListObject> {
        const result = await this.client.request('PATCH', this.client.path(`/api/console/lists/${id}`), data, options);

        return this.client.transport.denormalize<ListObject>(result);
    }
}
