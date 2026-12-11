<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Relay\Project;

use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\Http\QueryString;
use Hyvor\Sdk\Relay\Dto\AnalyticsStatsResponse;
use Hyvor\Sdk\Relay\Project;
use Hyvor\Sdk\RequestOptions;

/**
 * `$client->project($projectId)->analytics`
 */
final class AnalyticsResource
{
    public function __construct(private readonly Project $client)
    {
    }

    /**
     * Get analytics stats
     *
     * Returns the total sends count, bounce rate, and complaint rate for the specified period.
     *
     * GET /api/console/analytics/stats
     *
     * @param array{
     *     period?: '30d'|'7d'|'24h',
     * } $query
     *
     * @throws HyvorApiException
     */
    public function stats(array $query = [], ?RequestOptions $options = null): AnalyticsStatsResponse
    {
        $result = $this->client->request('GET', $this->client->path('/api/console/analytics/stats') . QueryString::build($query), null, $options);

        return $this->client->transport->denormalize($result, AnalyticsStatsResponse::class);
    }

    /**
     * Get sends chart data
     *
     * Returns daily send counts (total, bounced, complained, accepted, queued) for the last 30 days.
     *
     * GET /api/console/analytics/sends/chart
     *
     * @return array<mixed>
     *
     * @throws HyvorApiException
     */
    public function sendsChart(?RequestOptions $options = null): array
    {
        return $this->client->request('GET', $this->client->path('/api/console/analytics/sends/chart'), null, $options);
    }
}
