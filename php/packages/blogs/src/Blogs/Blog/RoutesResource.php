<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Blog;

use Hyvor\Sdk\Blogs\Blog;
use Hyvor\Sdk\Blogs\Dto\Route;
use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\RequestOptions;

/**
 * `$client->blog($subdomain)->routes`
 */
final class RoutesResource
{
    public function __construct(private readonly Blog $client)
    {
    }

    /**
     * List routes
     *
     * Returns the custom routes of the blog.
     *
     * GET /routes
     *
     * @return Route[]
     *
     * @throws HyvorApiException
     */
    public function list(?RequestOptions $options = null): array
    {
        $result = $this->client->request('GET', $this->client->path('/routes'), null, $options);

        return $this->client->transport->denormalizeList($result, Route::class);
    }

    /**
     * Create a route
     *
     * Creates a custom route that maps a path to a template.
     *
     * POST /route
     *
     * @param array{
     *     name: string,
     *     match: string,
     *     template: string,
     *     posts_filter?: string|null,
     *     content_type?: string|null,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function create(array $data, ?RequestOptions $options = null): Route
    {
        $result = $this->client->request('POST', $this->client->path('/route'), $data, $options);

        return $this->client->transport->denormalize($result, Route::class);
    }

    /**
     * Delete a route
     *
     * Deletes a custom route.
     *
     * DELETE /route/{id}
     *
     * @throws HyvorApiException
     */
    public function delete(int $id, ?RequestOptions $options = null): void
    {
        $this->client->request('DELETE', $this->client->path('/route/' . $id), null, $options);
    }

    /**
     * Update a route
     *
     * Updates a custom route.
     *
     * PATCH /route/{id}
     *
     * @param array{
     *     name?: string|null,
     *     match?: string|null,
     *     template?: string|null,
     *     posts_filter?: string|null,
     *     content_type?: string|null,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function update(int $id, array $data, ?RequestOptions $options = null): Route
    {
        $result = $this->client->request('PATCH', $this->client->path('/route/' . $id), $data, $options);

        return $this->client->transport->denormalize($result, Route::class);
    }
}
