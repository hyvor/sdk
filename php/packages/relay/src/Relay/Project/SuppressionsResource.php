<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Relay\Project;

use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\Http\QueryString;
use Hyvor\Sdk\Relay\Dto\Suppression;
use Hyvor\Sdk\Relay\Project;
use Hyvor\Sdk\RequestOptions;

/**
 * `$client->project($apiKey)->suppressions`
 */
final class SuppressionsResource
{
    public function __construct(private readonly Project $client)
    {
    }

    /**
     * Get all suppressions
     *
     * Returns suppressed email addresses for the project.
     *
     * GET /api/console/suppressions
     *
     * @param array{
     *     limit?: int,
     *     offset?: int,
     *     email?: string|null,
     *     reason?: 'bounce'|'complaint'|null,
     * } $query
     *
     * @return Suppression[]
     *
     * @throws HyvorApiException
     */
    public function list(array $query = [], ?RequestOptions $options = null): array
    {
        $result = $this->client->request('GET', $this->client->path('/api/console/suppressions') . QueryString::build($query), null, $options);

        return $this->client->transport->denormalizeList($result, Suppression::class);
    }

    /**
     * Delete a suppression
     *
     * Removes an email address from the project suppressions list.
     *
     * DELETE /api/console/suppressions/{id}
     *
     * @throws HyvorApiException
     */
    public function delete(int $id, ?RequestOptions $options = null): void
    {
        $this->client->request('DELETE', $this->client->path('/api/console/suppressions/' . $id), null, $options);
    }
}
