import type { Blog } from '../Blog.js';
import type { CreateGuestUserInput, CreateUserInput, CreateUserVariantInput, DeleteUserVariantInput, UpdateUserInput, UpdateUserVariantInput, User, UsersCheckSlugAvailabilityResponse, UsersListResponse, UserVariant } from '../Dto.js';
import { buildQueryString, type RequestOptions } from '@hyvor/sdk-core';

/**
 * `client.blog(subdomain).users`
 */
export class UsersResource {
    constructor(private readonly client: Blog) {
    }

    /**
     * List users
     *
     * Returns the users of the blog along with the number of users used by the plan.
     *
     * GET /users
     */
    async list(query: { limit?: number; offset?: number; search?: string | null } = {}, options?: RequestOptions): Promise<UsersListResponse> {
        const result = await this.client.request('GET', this.client.path('/users') + buildQueryString(query), null, options);

        return this.client.transport.denormalize<UsersListResponse>(result);
    }

    /**
     * Create a user
     *
     * Adds a HYVOR user to the blog with the given role.
     *
     * POST /user
     */
    async create(data: CreateUserInput, options?: RequestOptions): Promise<User> {
        const result = await this.client.request('POST', this.client.path('/user'), data, options);

        return this.client.transport.denormalize<User>(result);
    }

    /**
     * Create a guest user
     *
     * Creates a guest user (an author without a HYVOR account).
     *
     * POST /user/guest
     */
    async createGuest(data: CreateGuestUserInput, options?: RequestOptions): Promise<User> {
        const result = await this.client.request('POST', this.client.path('/user/guest'), data, options);

        return this.client.transport.denormalize<User>(result);
    }

    /**
     * Delete a user
     *
     * Removes a user from the blog.
     *
     * DELETE /user/{id}
     */
    async delete(id: number, options?: RequestOptions): Promise<void> {
        await this.client.request('DELETE', this.client.path(`/user/${id}`), null, options);
    }

    /**
     * Update a user
     *
     * Updates a user of the blog. Only the provided fields are updated.
     *
     * PATCH /user/{id}
     */
    async update(id: number, data: UpdateUserInput, options?: RequestOptions): Promise<User> {
        const result = await this.client.request('PATCH', this.client.path(`/user/${id}`), data, options);

        return this.client.transport.denormalize<User>(result);
    }

    /**
     * Check user slug availability
     *
     * Checks whether a slug can be used by the user.
     *
     * GET /user/{id}/slug-available
     */
    async checkSlugAvailability(id: number, query: { slug: string }, options?: RequestOptions): Promise<UsersCheckSlugAvailabilityResponse> {
        const result = await this.client.request('GET', this.client.path(`/user/${id}/slug-available`) + buildQueryString(query), null, options);

        return this.client.transport.denormalize<UsersCheckSlugAvailabilityResponse>(result);
    }

    /**
     * Create a user variant
     *
     * Creates the translation (variant) of a user profile for a language.
     *
     * POST /user/{id}/variant
     */
    async createVariant(id: number, data: CreateUserVariantInput, options?: RequestOptions): Promise<UserVariant> {
        const result = await this.client.request('POST', this.client.path(`/user/${id}/variant`), data, options);

        return this.client.transport.denormalize<UserVariant>(result);
    }

    /**
     * Delete a user variant
     *
     * Deletes the translation (variant) of a user profile for a language.
     *
     * DELETE /user/{id}/variant
     */
    async deleteVariant(id: number, data: DeleteUserVariantInput, options?: RequestOptions): Promise<void> {
        await this.client.request('DELETE', this.client.path(`/user/${id}/variant`), data, options);
    }

    /**
     * Update a user variant
     *
     * Updates the translation (variant) of a user profile for a language.
     *
     * PATCH /user/{id}/variant
     */
    async updateVariant(id: number, data: UpdateUserVariantInput, options?: RequestOptions): Promise<UserVariant> {
        const result = await this.client.request('PATCH', this.client.path(`/user/${id}/variant`), data, options);

        return this.client.transport.denormalize<UserVariant>(result);
    }
}
