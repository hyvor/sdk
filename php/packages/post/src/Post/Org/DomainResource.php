<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Post\Org;

use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\Http\Transport;
use Hyvor\Sdk\Post\Dto\Domain;
use Hyvor\Sdk\Post\Dto\DomainVerifyResponse;
use Hyvor\Sdk\RequestOptions;

/**
 * `$client->org->domain`
 */
final class DomainResource
{
    public function __construct(private readonly Transport $transport)
    {
    }

    /**
     * Get domains of the current organization
     *
     * Get all sending domains registered by the current organization.
     *
     * GET /api/console/domains
     *
     * @return Domain[]
     *
     * @throws HyvorApiException
     */
    public function list(?RequestOptions $options = null): array
    {
        $result = $this->transport->request('GET', '/api/console/domains', null, $options);

        return $this->transport->denormalizeList($result, Domain::class);
    }

    /**
     * Create a domain
     *
     * Registers a new sending domain for the current organization. The domain must be verified before it can be used to send emails.
     *
     * POST /api/console/domains
     *
     * @param array{
     *     domain: string,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function create(array $data, ?RequestOptions $options = null): Domain
    {
        $result = $this->transport->request('POST', '/api/console/domains', $data, $options);

        return $this->transport->denormalize($result, Domain::class);
    }

    /**
     * Verify a domain
     *
     * Verifies the DNS records of a domain owned by the current organization.
     *
     * POST /api/console/domains/{id}/verify
     *
     * @throws HyvorApiException
     */
    public function verify(int $id, ?RequestOptions $options = null): DomainVerifyResponse
    {
        $result = $this->transport->request('POST', '/api/console/domains/' . $id . '/verify', null, $options);

        return $this->transport->denormalize($result, DomainVerifyResponse::class);
    }

    /**
     * Delete a domain
     *
     * Deletes a domain owned by the current organization.
     *
     * DELETE /api/console/domains/{id}
     *
     * @throws HyvorApiException
     */
    public function delete(int $id, ?RequestOptions $options = null): void
    {
        $this->transport->request('DELETE', '/api/console/domains/' . $id, null, $options);
    }
}
