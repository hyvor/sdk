<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Post\Newsletter;

use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\Post\Dto\ImportsGetLimitsResponse;
use Hyvor\Sdk\Post\Dto\SubscriberImport;
use Hyvor\Sdk\Post\Newsletter;
use Hyvor\Sdk\RequestOptions;

/**
 * `$client->newsletter($newsletterId)->imports`
 */
final class ImportsResource
{
    public function __construct(private readonly Newsletter $client)
    {
    }

    /**
     * Upload a subscriber import file
     *
     * Uploads a CSV file of subscribers to import. Returns the parsed fields and row count so that the fields can be mapped before starting the import.
     *
     * POST /api/console/imports/upload
     *
     * @param array{
     *     source: string,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function upload(array $data, ?RequestOptions $options = null): SubscriberImport
    {
        $result = $this->client->request('POST', $this->client->path('/api/console/imports/upload'), $data, $options);

        return $this->client->transport->denormalize($result, SubscriberImport::class);
    }

    /**
     * Start a subscriber import
     *
     * Starts an import using the field mapping provided for a previously uploaded subscriber import file.
     *
     * POST /api/console/imports/{id}
     *
     * @param array{
     *     mapping: array<string, string|null>,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function start(int $id, array $data, ?RequestOptions $options = null): SubscriberImport
    {
        $result = $this->client->request('POST', $this->client->path('/api/console/imports/' . $id), $data, $options);

        return $this->client->transport->denormalize($result, SubscriberImport::class);
    }

    /**
     * Get subscriber imports
     *
     * Get all subscriber imports of the newsletter.
     *
     * GET /api/console/imports
     *
     * @return SubscriberImport[]
     *
     * @throws HyvorApiException
     */
    public function list(?RequestOptions $options = null): array
    {
        $result = $this->client->request('GET', $this->client->path('/api/console/imports'), null, $options);

        return $this->client->transport->denormalizeList($result, SubscriberImport::class);
    }

    /**
     * Get subscriber import limits
     *
     * Get whether the newsletter has reached its daily or monthly subscriber import limits.
     *
     * GET /api/console/imports/limits
     *
     * @throws HyvorApiException
     */
    public function getLimits(?RequestOptions $options = null): ImportsGetLimitsResponse
    {
        $result = $this->client->request('GET', $this->client->path('/api/console/imports/limits'), null, $options);

        return $this->client->transport->denormalize($result, ImportsGetLimitsResponse::class);
    }
}
