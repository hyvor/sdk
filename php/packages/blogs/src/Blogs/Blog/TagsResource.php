<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Blog;

use Hyvor\Sdk\Blogs\Blog;
use Hyvor\Sdk\Blogs\Dto\Tag;
use Hyvor\Sdk\Blogs\Dto\TagsCheckSlugAvailabilityResponse;
use Hyvor\Sdk\Blogs\Dto\TagVariant;
use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\Http\QueryString;
use Hyvor\Sdk\RequestOptions;

/**
 * `$client->blog($subdomain)->tags`
 */
final class TagsResource
{
    public function __construct(private readonly Blog $client)
    {
    }

    /**
     * List tags
     *
     * Returns the tags of the blog, optionally filtered by a search term.
     *
     * GET /tags
     *
     * @param array{
     *     limit?: int,
     *     offset?: int,
     *     search?: string|null,
     * } $query
     *
     * @return Tag[]
     *
     * @throws HyvorApiException
     */
    public function list(array $query = [], ?RequestOptions $options = null): array
    {
        $result = $this->client->request('GET', $this->client->path('/tags') . QueryString::build($query), null, $options);

        return $this->client->transport->denormalizeList($result, Tag::class);
    }

    /**
     * Create a tag
     *
     * Creates a tag with a variant in the primary language.
     *
     * POST /tag
     *
     * @param array{
     *     name: string,
     *     is_private?: bool,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function create(array $data, ?RequestOptions $options = null): Tag
    {
        $result = $this->client->request('POST', $this->client->path('/tag'), $data, $options);

        return $this->client->transport->denormalize($result, Tag::class);
    }

    /**
     * Delete a tag
     *
     * Deletes a tag and removes it from all posts.
     *
     * DELETE /tag/{id}
     *
     * @throws HyvorApiException
     */
    public function delete(int $id, ?RequestOptions $options = null): void
    {
        $this->client->request('DELETE', $this->client->path('/tag/' . $id), null, $options);
    }

    /**
     * Update a tag
     *
     * Updates the settings of a tag that are shared across all languages. Only the provided fields are updated.
     *
     * PATCH /tag/{id}
     *
     * @param array{
     *     is_private?: bool|null,
     *     slug?: string|null,
     *     code_head?: string|null,
     *     code_foot?: string|null,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function update(int $id, array $data, ?RequestOptions $options = null): Tag
    {
        $result = $this->client->request('PATCH', $this->client->path('/tag/' . $id), $data, $options);

        return $this->client->transport->denormalize($result, Tag::class);
    }

    /**
     * Check tag slug availability
     *
     * Checks whether a slug can be used by the tag.
     *
     * GET /tag/{id}/slug-available
     *
     * @param array{
     *     slug: string,
     * } $query
     *
     * @throws HyvorApiException
     */
    public function checkSlugAvailability(int $id, array $query, ?RequestOptions $options = null): TagsCheckSlugAvailabilityResponse
    {
        $result = $this->client->request('GET', $this->client->path('/tag/' . $id . '/slug-available') . QueryString::build($query), null, $options);

        return $this->client->transport->denormalize($result, TagsCheckSlugAvailabilityResponse::class);
    }

    /**
     * Create a tag variant
     *
     * Creates the translation (variant) of a tag for a language.
     *
     * POST /tag/{id}/variant
     *
     * @param array{
     *     language_id: int,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function createVariant(int $id, array $data, ?RequestOptions $options = null): TagVariant
    {
        $result = $this->client->request('POST', $this->client->path('/tag/' . $id . '/variant'), $data, $options);

        return $this->client->transport->denormalize($result, TagVariant::class);
    }

    /**
     * Delete a tag variant
     *
     * Deletes the translation (variant) of a tag for a language. The primary language variant cannot be deleted.
     *
     * DELETE /tag/{id}/variant
     *
     * @param array{
     *     language_id: int,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function deleteVariant(int $id, array $data, ?RequestOptions $options = null): void
    {
        $this->client->request('DELETE', $this->client->path('/tag/' . $id . '/variant'), $data, $options);
    }

    /**
     * Update a tag variant
     *
     * Updates the name and description of a tag variant.
     *
     * PATCH /tag/{id}/variant
     *
     * @param array{
     *     language_id: int,
     *     name?: string|null,
     *     description?: string|null,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function updateVariant(int $id, array $data, ?RequestOptions $options = null): TagVariant
    {
        $result = $this->client->request('PATCH', $this->client->path('/tag/' . $id . '/variant'), $data, $options);

        return $this->client->transport->denormalize($result, TagVariant::class);
    }
}
