<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Blog;

use Hyvor\Sdk\Blogs\Blog;
use Hyvor\Sdk\Blogs\Dto\User;
use Hyvor\Sdk\Blogs\Dto\UsersCheckSlugAvailabilityResponse;
use Hyvor\Sdk\Blogs\Dto\UsersListResponse;
use Hyvor\Sdk\Blogs\Dto\UserVariant;
use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\Http\QueryString;
use Hyvor\Sdk\RequestOptions;

/**
 * `$client->blog($subdomain)->users`
 */
final class UsersResource
{
    public function __construct(private readonly Blog $client)
    {
    }

    /**
     * List users
     *
     * Returns the users of the blog along with the number of users used by the plan.
     *
     * GET /users
     *
     * @param array{
     *     limit?: int,
     *     offset?: int,
     *     search?: string|null,
     * } $query
     *
     * @throws HyvorApiException
     */
    public function list(array $query = [], ?RequestOptions $options = null): UsersListResponse
    {
        $result = $this->client->request('GET', $this->client->path('/users') . QueryString::build($query), null, $options);

        return $this->client->transport->denormalize($result, UsersListResponse::class);
    }

    /**
     * Create a user
     *
     * Adds a HYVOR user to the blog with the given role.
     *
     * POST /user
     *
     * @param array{
     *     hyvor_user_id: int,
     *     role: 'admin'|'editor'|'writer'|'contributor',
     * } $data
     *
     * @throws HyvorApiException
     */
    public function create(array $data, ?RequestOptions $options = null): User
    {
        $result = $this->client->request('POST', $this->client->path('/user'), $data, $options);

        return $this->client->transport->denormalize($result, User::class);
    }

    /**
     * Create a guest user
     *
     * Creates a guest user (an author without a HYVOR account).
     *
     * POST /user/guest
     *
     * @param array{
     *     name: string,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function createGuest(array $data, ?RequestOptions $options = null): User
    {
        $result = $this->client->request('POST', $this->client->path('/user/guest'), $data, $options);

        return $this->client->transport->denormalize($result, User::class);
    }

    /**
     * Delete a user
     *
     * Removes a user from the blog.
     *
     * DELETE /user/{id}
     *
     * @throws HyvorApiException
     */
    public function delete(int $id, ?RequestOptions $options = null): void
    {
        $this->client->request('DELETE', $this->client->path('/user/' . $id), null, $options);
    }

    /**
     * Update a user
     *
     * Updates a user of the blog. Only the provided fields are updated.
     *
     * PATCH /user/{id}
     *
     * @param array{
     *     hyvor_user_id?: int|null,
     *     role?: 'admin'|'editor'|'writer'|'contributor'|null,
     *     status?: 'active'|'blocked'|null,
     *     slug?: string|null,
     *     email?: string|null,
     *     website_url?: string|null,
     *     picture_url?: string|null,
     *     social_facebook?: string|null,
     *     social_twitter?: string|null,
     *     social_linkedin?: string|null,
     *     social_youtube?: string|null,
     *     social_tiktok?: string|null,
     *     social_instagram?: string|null,
     *     social_github?: string|null,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function update(int $id, array $data, ?RequestOptions $options = null): User
    {
        $result = $this->client->request('PATCH', $this->client->path('/user/' . $id), $data, $options);

        return $this->client->transport->denormalize($result, User::class);
    }

    /**
     * Check user slug availability
     *
     * Checks whether a slug can be used by the user.
     *
     * GET /user/{id}/slug-available
     *
     * @param array{
     *     slug: string,
     * } $query
     *
     * @throws HyvorApiException
     */
    public function checkSlugAvailability(int $id, array $query, ?RequestOptions $options = null): UsersCheckSlugAvailabilityResponse
    {
        $result = $this->client->request('GET', $this->client->path('/user/' . $id . '/slug-available') . QueryString::build($query), null, $options);

        return $this->client->transport->denormalize($result, UsersCheckSlugAvailabilityResponse::class);
    }

    /**
     * Create a user variant
     *
     * Creates the translation (variant) of a user profile for a language.
     *
     * POST /user/{id}/variant
     *
     * @param array{
     *     language_id: int,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function createVariant(int $id, array $data, ?RequestOptions $options = null): UserVariant
    {
        $result = $this->client->request('POST', $this->client->path('/user/' . $id . '/variant'), $data, $options);

        return $this->client->transport->denormalize($result, UserVariant::class);
    }

    /**
     * Delete a user variant
     *
     * Deletes the translation (variant) of a user profile for a language.
     *
     * DELETE /user/{id}/variant
     *
     * @param array{
     *     language_id: int,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function deleteVariant(int $id, array $data, ?RequestOptions $options = null): void
    {
        $this->client->request('DELETE', $this->client->path('/user/' . $id . '/variant'), $data, $options);
    }

    /**
     * Update a user variant
     *
     * Updates the translation (variant) of a user profile for a language.
     *
     * PATCH /user/{id}/variant
     *
     * @param array{
     *     language_id: int,
     *     name?: string|null,
     *     bio?: string|null,
     *     location?: string|null,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function updateVariant(int $id, array $data, ?RequestOptions $options = null): UserVariant
    {
        $result = $this->client->request('PATCH', $this->client->path('/user/' . $id . '/variant'), $data, $options);

        return $this->client->transport->denormalize($result, UserVariant::class);
    }
}
