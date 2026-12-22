<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Post\Newsletter;

use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\Http\QueryString;
use Hyvor\Sdk\Post\Dto\Issue;
use Hyvor\Sdk\Post\Dto\IssuesGetReportResponse;
use Hyvor\Sdk\Post\Dto\IssuesGetTestDataResponse;
use Hyvor\Sdk\Post\Dto\IssuesPreviewResponse;
use Hyvor\Sdk\Post\Dto\IssuesSendTestResponse;
use Hyvor\Sdk\Post\Dto\IssuesStats;
use Hyvor\Sdk\Post\Dto\Send;
use Hyvor\Sdk\Post\Newsletter;
use Hyvor\Sdk\RequestOptions;

/**
 * `$client->newsletter($newsletterId)->issues`
 */
final class IssuesResource
{
    public function __construct(private readonly Newsletter $client)
    {
    }

    /**
     * Get issues
     *
     * Get issues of the newsletter, paginated and ordered by most recently created. Can be filtered by status and searched by subject. Includes delivery stats.
     *
     * GET /api/console/issues
     *
     * @param array{
     *     limit?: int,
     *     offset?: int,
     *     status?: 'draft'|'scheduled'|'sending'|'sent'|null,
     *     search?: string|null,
     * } $query
     *
     * @return Issue[]
     *
     * @throws HyvorApiException
     */
    public function list(array $query = [], ?RequestOptions $options = null): array
    {
        $result = $this->client->request('GET', $this->client->path('/api/console/issues') . QueryString::build($query), null, $options);

        return $this->client->transport->denormalizeList($result, Issue::class);
    }

    /**
     * Create an issue
     *
     * Creates a new draft issue for the newsletter.
     *
     * POST /api/console/issues
     *
     * @throws HyvorApiException
     */
    public function create(?RequestOptions $options = null): Issue
    {
        $result = $this->client->request('POST', $this->client->path('/api/console/issues'), null, $options);

        return $this->client->transport->denormalize($result, Issue::class);
    }

    /**
     * Get issue stats
     *
     * Get the number of issues by status.
     *
     * GET /api/console/issues/stats
     *
     * @throws HyvorApiException
     */
    public function stats(?RequestOptions $options = null): IssuesStats
    {
        $result = $this->client->request('GET', $this->client->path('/api/console/issues/stats'), null, $options);

        return $this->client->transport->denormalize($result, IssuesStats::class);
    }

    /**
     * Get an issue
     *
     * Get an issue by ID.
     *
     * GET /api/console/issues/{id}
     *
     * @throws HyvorApiException
     */
    public function get(int $id, ?RequestOptions $options = null): Issue
    {
        $result = $this->client->request('GET', $this->client->path('/api/console/issues/' . $id), null, $options);

        return $this->client->transport->denormalize($result, Issue::class);
    }

    /**
     * Delete an issue
     *
     * Deletes a draft issue. Issues that are not in draft status cannot be deleted.
     *
     * DELETE /api/console/issues/{id}
     *
     * @throws HyvorApiException
     */
    public function delete(int $id, ?RequestOptions $options = null): void
    {
        $this->client->request('DELETE', $this->client->path('/api/console/issues/' . $id), null, $options);
    }

    /**
     * Update an issue
     *
     * Updates a draft issue: its subject, content, sending profile, or lists.
     *
     * PATCH /api/console/issues/{id}
     *
     * @param array{
     *     subject?: string|null,
     *     lists: list<int>|array<string, int>,
     *     content?: string|null,
     *     sending_profile_id: int,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function update(int $id, array $data, ?RequestOptions $options = null): Issue
    {
        $result = $this->client->request('PATCH', $this->client->path('/api/console/issues/' . $id), $data, $options);

        return $this->client->transport->denormalize($result, Issue::class);
    }

    /**
     * Send an issue
     *
     * Sends a draft issue to its subscribers. Validates the issue, license, and monthly email limits before queuing the send.
     *
     * POST /api/console/issues/{id}/send
     *
     * @throws HyvorApiException
     */
    public function send(int $id, ?RequestOptions $options = null): Issue
    {
        $result = $this->client->request('POST', $this->client->path('/api/console/issues/' . $id . '/send'), null, $options);

        return $this->client->transport->denormalize($result, Issue::class);
    }

    /**
     * Get issue test data
     *
     * Get data useful for sending a test email of an issue: verified domains, and suggested and previously used test email addresses.
     *
     * GET /api/console/issues/{id}/test
     *
     * @throws HyvorApiException
     */
    public function getTestData(int $id, ?RequestOptions $options = null): IssuesGetTestDataResponse
    {
        $result = $this->client->request('GET', $this->client->path('/api/console/issues/' . $id . '/test'), null, $options);

        return $this->client->transport->denormalize($result, IssuesGetTestDataResponse::class);
    }

    /**
     * Send a test issue email
     *
     * Sends a test email of a draft issue to the given email addresses. Test emails can only be sent to verified domains or emails of newsletter users.
     *
     * POST /api/console/issues/{id}/test
     *
     * @param array{
     *     emails: list<string>|array<string, string>,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function sendTest(int $id, array $data, ?RequestOptions $options = null): IssuesSendTestResponse
    {
        $result = $this->client->request('POST', $this->client->path('/api/console/issues/' . $id . '/test'), $data, $options);

        return $this->client->transport->denormalize($result, IssuesSendTestResponse::class);
    }

    /**
     * Preview an issue
     *
     * Renders the HTML preview of an issue, and returns the number of subscribers it would be sendable to.
     *
     * GET /api/console/issues/{id}/preview
     *
     * @throws HyvorApiException
     */
    public function preview(int $id, ?RequestOptions $options = null): IssuesPreviewResponse
    {
        $result = $this->client->request('GET', $this->client->path('/api/console/issues/' . $id . '/preview'), null, $options);

        return $this->client->transport->denormalize($result, IssuesPreviewResponse::class);
    }

    /**
     * Get issue sending progress
     *
     * Get the sending progress of an issue that is currently being sent.
     *
     * GET /api/console/issues/{id}/progress
     *
     * @throws HyvorApiException
     */
    public function getProgress(int $id, ?RequestOptions $options = null): void
    {
        $this->client->request('GET', $this->client->path('/api/console/issues/' . $id . '/progress'), null, $options);
    }

    /**
     * Get issue sends
     *
     * Get individual sends of an issue, paginated and optionally filtered by search term or send type.
     *
     * GET /api/console/issues/{id}/sends
     *
     * @return Send[]
     *
     * @throws HyvorApiException
     */
    public function listSends(int $id, ?RequestOptions $options = null): array
    {
        $result = $this->client->request('GET', $this->client->path('/api/console/issues/' . $id . '/sends'), null, $options);

        return $this->client->transport->denormalizeList($result, Send::class);
    }

    /**
     * Get issue report
     *
     * Get the delivery, open, click, bounce, and complaint counts of an issue.
     *
     * GET /api/console/issues/{id}/report
     *
     * @throws HyvorApiException
     */
    public function getReport(int $id, ?RequestOptions $options = null): IssuesGetReportResponse
    {
        $result = $this->client->request('GET', $this->client->path('/api/console/issues/' . $id . '/report'), null, $options);

        return $this->client->transport->denormalize($result, IssuesGetReportResponse::class);
    }
}
