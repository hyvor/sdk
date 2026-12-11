<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Post\Newsletter;

use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\Post\Dto\SubscriberExport;
use Hyvor\Sdk\Post\Newsletter;
use Hyvor\Sdk\RequestOptions;

/**
 * `$client->newsletter($newsletterId)->exports`
 */
final class ExportsResource
{
    public function __construct(private readonly Newsletter $client)
    {
    }

    /**
     * Get subscriber exports
     *
     * Get all subscriber exports of the newsletter.
     *
     * GET /api/console/export
     *
     * @return SubscriberExport[]
     *
     * @throws HyvorApiException
     */
    public function list(?RequestOptions $options = null): array
    {
        $result = $this->client->request('GET', $this->client->path('/api/console/export'), null, $options);

        return $this->client->transport->denormalizeList($result, SubscriberExport::class);
    }

    /**
     * Export subscribers
     *
     * Starts a new export of all subscribers of the newsletter.
     *
     * POST /api/console/export
     *
     * @throws HyvorApiException
     */
    public function create(?RequestOptions $options = null): SubscriberExport
    {
        $result = $this->client->request('POST', $this->client->path('/api/console/export'), null, $options);

        return $this->client->transport->denormalize($result, SubscriberExport::class);
    }
}
