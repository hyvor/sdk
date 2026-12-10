<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Blog;

use Hyvor\Sdk\Blogs\Blog;
use Hyvor\Sdk\Blogs\Dto\Navigation;
use Hyvor\Sdk\Blogs\Dto\NavigationVariant;
use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\RequestOptions;

/**
 * `$client->blog($subdomain)->navigations`
 */
final class NavigationsResource
{
    public function __construct(private readonly Blog $client)
    {
    }

    /**
     * List navigations
     *
     * Returns the navigation items of the blog.
     *
     * GET /navigations
     *
     * @return Navigation[]
     *
     * @throws HyvorApiException
     */
    public function list(?RequestOptions $options = null): array
    {
        $result = $this->client->request('GET', $this->client->path('/navigations'), null, $options);

        return $this->client->transport->denormalizeList($result, Navigation::class);
    }

    /**
     * Sort navigations
     *
     * Sets the order of navigation items using the given list of navigation IDs.
     *
     * PATCH /navigations/sort
     *
     * @param array{
     *     ids: list<int>,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function sort(array $data, ?RequestOptions $options = null): void
    {
        $this->client->request('PATCH', $this->client->path('/navigations/sort'), $data, $options);
    }

    /**
     * Create a navigation
     *
     * Creates a navigation item.
     *
     * POST /navigation
     *
     * @param array{
     *     url: string,
     *     name: string,
     *     type: 'header'|'footer',
     * } $data
     *
     * @throws HyvorApiException
     */
    public function create(array $data, ?RequestOptions $options = null): Navigation
    {
        $result = $this->client->request('POST', $this->client->path('/navigation'), $data, $options);

        return $this->client->transport->denormalize($result, Navigation::class);
    }

    /**
     * Delete a navigation
     *
     * Deletes a navigation item and its variants.
     *
     * DELETE /navigation/{id}
     *
     * @throws HyvorApiException
     */
    public function delete(int $id, ?RequestOptions $options = null): void
    {
        $this->client->request('DELETE', $this->client->path('/navigation/' . $id), null, $options);
    }

    /**
     * Update a navigation
     *
     * Updates a navigation item.
     *
     * PATCH /navigation/{id}
     *
     * @param array{
     *     url: string,
     *     type: 'header'|'footer',
     * } $data
     *
     * @throws HyvorApiException
     */
    public function update(int $id, array $data, ?RequestOptions $options = null): Navigation
    {
        $result = $this->client->request('PATCH', $this->client->path('/navigation/' . $id), $data, $options);

        return $this->client->transport->denormalize($result, Navigation::class);
    }

    /**
     * Create a navigation variant
     *
     * Creates the translation (variant) of a navigation item for a language.
     *
     * POST /navigation/{id}/variant
     *
     * @param array{
     *     language_id: int,
     *     name?: string|null,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function createVariant(int $id, array $data, ?RequestOptions $options = null): NavigationVariant
    {
        $result = $this->client->request('POST', $this->client->path('/navigation/' . $id . '/variant'), $data, $options);

        return $this->client->transport->denormalize($result, NavigationVariant::class);
    }

    /**
     * Delete a navigation variant
     *
     * Deletes the translation (variant) of a navigation item for a language.
     *
     * DELETE /navigation/{id}/variant
     *
     * @param array{
     *     language_id: int,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function deleteVariant(int $id, array $data, ?RequestOptions $options = null): void
    {
        $this->client->request('DELETE', $this->client->path('/navigation/' . $id . '/variant'), $data, $options);
    }

    /**
     * Update a navigation variant
     *
     * Updates the translation (variant) of a navigation item for a language.
     *
     * PATCH /navigation/{id}/variant
     *
     * @param array{
     *     language_id: int,
     *     name: string,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function updateVariant(int $id, array $data, ?RequestOptions $options = null): NavigationVariant
    {
        $result = $this->client->request('PATCH', $this->client->path('/navigation/' . $id . '/variant'), $data, $options);

        return $this->client->transport->denormalize($result, NavigationVariant::class);
    }
}
