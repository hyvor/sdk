<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Blog;

use Hyvor\Sdk\Blogs\Blog;
use Hyvor\Sdk\Blogs\Dto\ApiKey;
use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\RequestOptions;

/**
 * `$client->blog($subdomain)->api_keys`
 */
final class ApiKeysResource
{
    public function __construct(private readonly Blog $client)
    {
    }

    /**
     * List API keys
     *
     * Returns all API keys of the blog.
     *
     * GET /api-keys
     *
     * @return ApiKey[]
     *
     * @throws HyvorApiException
     */
    public function list(?RequestOptions $options = null): array
    {
        $result = $this->client->request('GET', $this->client->path('/api-keys'), null, $options);

        return $this->client->transport->denormalizeList($result, ApiKey::class);
    }

    /**
     * Create an API key
     *
     * Creates a new API key. `console` keys are granted all Console API scopes; `delivery` keys are for the Delivery API.
     *
     * POST /api-key
     *
     * @param array{
     *     name: string,
     *     type: 'console'|'delivery',
     * } $data
     *
     * @throws HyvorApiException
     */
    public function create(array $data, ?RequestOptions $options = null): ApiKey
    {
        $result = $this->client->request('POST', $this->client->path('/api-key'), $data, $options);

        return $this->client->transport->denormalize($result, ApiKey::class);
    }

    /**
     * Delete an API key
     *
     * Permanently deletes an API key.
     *
     * DELETE /api-key/{id}
     *
     * @throws HyvorApiException
     */
    public function delete(int $id, ?RequestOptions $options = null): void
    {
        $this->client->request('DELETE', $this->client->path('/api-key/' . $id), null, $options);
    }

    /**
     * Regenerate an API key
     *
     * Generates a new key value for an API key. The previous value stops working immediately.
     *
     * PATCH /api-key/{id}
     *
     * @throws HyvorApiException
     */
    public function regenerate(int $id, ?RequestOptions $options = null): ApiKey
    {
        $result = $this->client->request('PATCH', $this->client->path('/api-key/' . $id), null, $options);

        return $this->client->transport->denormalize($result, ApiKey::class);
    }
}
