<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Post\Newsletter;

use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\Post\Dto\ApiKey;
use Hyvor\Sdk\Post\Newsletter;
use Hyvor\Sdk\RequestOptions;

/**
 * `$client->newsletter($newsletterId)->api_keys`
 */
final class ApiKeysResource
{
    public function __construct(private readonly Newsletter $client)
    {
    }

    /**
     * Get all API keys for a newsletter
     *
     * Returns all API keys of the newsletter. The raw key is not returned; only its metadata is.
     *
     * GET /api/console/api-keys
     *
     * @return ApiKey[]
     *
     * @throws HyvorApiException
     */
    public function list(?RequestOptions $options = null): array
    {
        $result = $this->client->request('GET', $this->client->path('/api/console/api-keys'), null, $options);

        return $this->client->transport->denormalizeList($result, ApiKey::class);
    }

    /**
     * Create a new API key
     *
     * Creates a new API key for the specified newsletter. The API key will be returned in the response, and it is important to store it securely as it will not be retrievable again.
     *
     * POST /api/console/api-keys
     *
     * @param array{
     *     name: string,
     *     scopes: list<string>,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function create(array $data, ?RequestOptions $options = null): ApiKey
    {
        $result = $this->client->request('POST', $this->client->path('/api/console/api-keys'), $data, $options);

        return $this->client->transport->denormalize($result, ApiKey::class);
    }

    /**
     * Regenerate an API key
     *
     * Regenerates the raw key of an API key. The previous key is invalidated immediately, and the new raw key is returned once.
     *
     * POST /api/console/api-keys/{id}
     *
     * @throws HyvorApiException
     */
    public function regenerate(int $id, ?RequestOptions $options = null): ApiKey
    {
        $result = $this->client->request('POST', $this->client->path('/api/console/api-keys/' . $id), null, $options);

        return $this->client->transport->denormalize($result, ApiKey::class);
    }

    /**
     * Delete an API key
     *
     * Permanently deletes an API key. Requests made with the deleted key will be rejected immediately.
     *
     * DELETE /api/console/api-keys/{id}
     *
     * @throws HyvorApiException
     */
    public function delete(int $id, ?RequestOptions $options = null): void
    {
        $this->client->request('DELETE', $this->client->path('/api/console/api-keys/' . $id), null, $options);
    }

    /**
     * Update an API key
     *
     * Updates the name, scopes, or enabled status of an API key.
     *
     * PATCH /api/console/api-keys/{id}
     *
     * @param array{
     *     name: string,
     *     is_enabled: bool,
     *     scopes: list<string>|array<string, string>,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function update(int $id, array $data, ?RequestOptions $options = null): ApiKey
    {
        $result = $this->client->request('PATCH', $this->client->path('/api/console/api-keys/' . $id), $data, $options);

        return $this->client->transport->denormalize($result, ApiKey::class);
    }
}
