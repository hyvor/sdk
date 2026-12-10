import type { CreateUserInput, DeleteUserInput, User } from '../Dto.js';
import type { Newsletter } from '../Newsletter.js';
import type { RequestOptions } from '@hyvor/sdk-core';

/**
 * `client.newsletter(newsletterId).users`
 */
export class UsersResource {
    constructor(private readonly client: Newsletter) {
    }

    /**
     * Get newsletter users
     *
     * Get all users of the newsletter.
     *
     * GET /api/console/users
     */
    async list(options?: RequestOptions): Promise<User[]> {
        const result = await this.client.request('GET', this.client.path('/api/console/users'), null, options);

        return this.client.transport.denormalizeList<User>(result);
    }

    /**
     * Add a newsletter user
     *
     * Adds a HYVOR user (identified by `user_id`) who is already a member of the organization to the newsletter.
     *
     * POST /api/console/users
     */
    async create(data: CreateUserInput, options?: RequestOptions): Promise<User> {
        const result = await this.client.request('POST', this.client.path('/api/console/users'), data, options);

        return this.client.transport.denormalize<User>(result);
    }

    /**
     * Remove a newsletter user
     *
     * Removes a user from the newsletter, identified by either its `id` or `user_id` (HYVOR user ID).
     *
     * DELETE /api/console/users
     */
    async delete(data: DeleteUserInput, options?: RequestOptions): Promise<void> {
        await this.client.request('DELETE', this.client.path('/api/console/users'), data, options);
    }
}
