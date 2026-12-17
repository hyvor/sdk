<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Relay\Project;

use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\Http\QueryString;
use Hyvor\Sdk\Relay\Dto\Domain;
use Hyvor\Sdk\Relay\Project;
use Hyvor\Sdk\RequestOptions;

/**
 * `$client->project($apiKey)->domains`
 */
final class DomainsResource
{
    public function __construct(private readonly Project $client)
    {
    }

    /**
     * Get all domains
     *
     * Returns all domains registered for the project.
     *
     * GET /api/console/domains
     *
     * @param array{
     *     limit?: int,
     *     offset?: int,
     *     search?: string|null,
     * } $query
     *
     * @return Domain[]
     *
     * @throws HyvorApiException
     */
    public function list(array $query = [], ?RequestOptions $options = null): array
    {
        $result = $this->client->request('GET', $this->client->path('/api/console/domains') . QueryString::build($query), null, $options);

        return $this->client->transport->denormalizeList($result, Domain::class);
    }

    /**
     * Create a domain
     *
     * Registers a new domain for the project. Generates DKIM keys by default unless a custom private key is provided.
     *
     * POST /api/console/domains
     *
     * @param array{
     *     domain: string,
     *     dkim_selector?: string|null,
     *     dkim_private_key?: string|null,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function create(array $data, ?RequestOptions $options = null): Domain
    {
        $result = $this->client->request('POST', $this->client->path('/api/console/domains'), $data, $options);

        return $this->client->transport->denormalize($result, Domain::class);
    }

    /**
     * Delete a domain
     *
     * Permanently deletes a domain from the project.
     *
     * DELETE /api/console/domains
     *
     * @param array{
     *     id?: int|null,
     *     domain?: string|null,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function delete(array $data, ?RequestOptions $options = null): void
    {
        $this->client->request('DELETE', $this->client->path('/api/console/domains'), $data, $options);
    }

    /**
     * Verify a domain
     *
     * Verifies the DKIM DNS records of a pending domain and updates its status.
     *
     * POST /api/console/domains/verify
     *
     * @param array{
     *     id?: int|null,
     *     domain?: string|null,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function verify(array $data, ?RequestOptions $options = null): Domain
    {
        $result = $this->client->request('POST', $this->client->path('/api/console/domains/verify'), $data, $options);

        return $this->client->transport->denormalize($result, Domain::class);
    }

    /**
     * Get a domain by ID or name
     *
     * Returns a single domain identified by its ID or domain name.
     *
     * GET /api/console/domains/by
     *
     * @param array{
     *     id?: int|null,
     *     domain?: string|null,
     * } $query
     *
     * @throws HyvorApiException
     */
    public function get(array $query = [], ?RequestOptions $options = null): Domain
    {
        $result = $this->client->request('GET', $this->client->path('/api/console/domains/by') . QueryString::build($query), null, $options);

        return $this->client->transport->denormalize($result, Domain::class);
    }
}
