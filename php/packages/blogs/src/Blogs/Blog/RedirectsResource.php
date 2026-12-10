<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Blog;

use Hyvor\Sdk\Blogs\Blog;
use Hyvor\Sdk\Blogs\Dto\Redirect;
use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\Http\QueryString;
use Hyvor\Sdk\RequestOptions;

/**
 * `$client->blog($subdomain)->redirects`
 */
final class RedirectsResource
{
    public function __construct(private readonly Blog $client)
    {
    }

    /**
     * List redirects
     *
     * Returns the redirects of the blog.
     *
     * GET /redirects
     *
     * @param array{
     *     search?: string|null,
     *     limit?: int,
     *     offset?: int,
     * } $query
     *
     * @return Redirect[]
     *
     * @throws HyvorApiException
     */
    public function list(array $query = [], ?RequestOptions $options = null): array
    {
        $result = $this->client->request('GET', $this->client->path('/redirects') . QueryString::build($query), null, $options);

        return $this->client->transport->denormalizeList($result, Redirect::class);
    }

    /**
     * Create a redirect
     *
     * Creates a redirect from one path to another.
     *
     * POST /redirect
     *
     * @param array{
     *     dynamic: bool,
     *     path: string,
     *     to: string,
     *     type: 'permanent'|'temporary',
     * } $data
     *
     * @throws HyvorApiException
     */
    public function create(array $data, ?RequestOptions $options = null): Redirect
    {
        $result = $this->client->request('POST', $this->client->path('/redirect'), $data, $options);

        return $this->client->transport->denormalize($result, Redirect::class);
    }

    /**
     * Delete a redirect
     *
     * Deletes a redirect.
     *
     * DELETE /redirect/{id}
     *
     * @throws HyvorApiException
     */
    public function delete(int $id, ?RequestOptions $options = null): void
    {
        $this->client->request('DELETE', $this->client->path('/redirect/' . $id), null, $options);
    }

    /**
     * Update a redirect
     *
     * Updates a redirect.
     *
     * PATCH /redirect/{id}
     *
     * @param array{
     *     path?: string|null,
     *     to?: string|null,
     *     type?: 'permanent'|'temporary'|null,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function update(int $id, array $data, ?RequestOptions $options = null): Redirect
    {
        $result = $this->client->request('PATCH', $this->client->path('/redirect/' . $id), $data, $options);

        return $this->client->transport->denormalize($result, Redirect::class);
    }
}
