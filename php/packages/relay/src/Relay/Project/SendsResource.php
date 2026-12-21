<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Relay\Project;

use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\Http\QueryString;
use Hyvor\Sdk\Relay\Dto\Send;
use Hyvor\Sdk\Relay\Dto\SendContent;
use Hyvor\Sdk\Relay\Dto\SendsRetryResponse;
use Hyvor\Sdk\Relay\Dto\SendsSendResponse;
use Hyvor\Sdk\Relay\Project;
use Hyvor\Sdk\RequestOptions;

/**
 * `$client->project($apiKey)->sends`
 */
final class SendsResource
{
    public function __construct(private readonly Project $client)
    {
    }

    /**
     * Get all sends
     *
     * Returns a paginated list of emails sent from the project.
     *
     * GET /api/console/sends
     *
     * @param array{
     *     limit?: int,
     *     before_id?: int|null,
     *     status?: 'queued'|'accepted'|'deferred'|'bounced'|'complained'|'suppressed'|'failed'|null,
     *     from?: string|null,
     *     to?: string|null,
     *     subject?: string|null,
     *     date_from?: string|null,
     *     date_to?: string|null,
     * } $query
     *
     * @return Send[]
     *
     * @throws HyvorApiException
     */
    public function list(array $query = [], ?RequestOptions $options = null): array
    {
        $result = $this->client->request('GET', $this->client->path('/api/console/sends') . QueryString::build($query), null, $options);

        return $this->client->transport->denormalizeList($result, Send::class);
    }

    /**
     * Send an email
     *
     * Sends an email from the project. Supports To, Cc, Bcc, attachments, and custom headers.
     *
     * POST /api/console/sends
     *
     * @param array{
     *     from: string|array{email: string, name?: string|null},
     *     to: string|array{email: string, name?: string|null}|list<string|array{email: string, name?: string|null}>,
     *     cc?: string|array{email: string, name?: string|null}|list<string|array{email: string, name?: string|null}>,
     *     bcc?: string|array{email: string, name?: string|null}|list<string|array{email: string, name?: string|null}>,
     *     subject?: string,
     *     body_html?: string|null,
     *     body_text?: string|null,
     *     headers?: array<string, string>,
     *     attachments?: list<array<string, string|null>>,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function send(array $data, ?RequestOptions $options = null): SendsSendResponse
    {
        $result = $this->client->request('POST', $this->client->path('/api/console/sends'), $data, $options, idempotent: true);

        return $this->client->transport->denormalize($result, SendsSendResponse::class);
    }

    /**
     * Get a send by ID
     *
     * Returns a single send including its recipients, attempts, and feedback.
     *
     * GET /api/console/sends/{id}
     *
     * @throws HyvorApiException
     */
    public function get(int $id, ?RequestOptions $options = null): Send
    {
        $result = $this->client->request('GET', $this->client->path('/api/console/sends/' . $id), null, $options);

        return $this->client->transport->denormalize($result, Send::class);
    }

    /**
     * Retry a failed send
     *
     * Retries sending to failed recipients of a send. Already queued sends are rescheduled to now.
     *
     * POST /api/console/sends/{id}/retry
     *
     * @param array{
     *     send_after?: int|null,
     *     recipient_ids?: list<int>|null,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function retry(int $id, array $data, ?RequestOptions $options = null): SendsRetryResponse
    {
        $result = $this->client->request('POST', $this->client->path('/api/console/sends/' . $id . '/retry'), $data, $options);

        return $this->client->transport->denormalize($result, SendsRetryResponse::class);
    }

    /**
     * Get a send by UUID
     *
     * Returns a single send by its public UUID.
     *
     * GET /api/console/sends/uuid/{uuid}
     *
     * @throws HyvorApiException
     */
    public function getByUuid(string $uuid, ?RequestOptions $options = null): Send
    {
        $result = $this->client->request('GET', $this->client->path('/api/console/sends/uuid/' . rawurlencode($uuid)), null, $options);

        return $this->client->transport->denormalize($result, Send::class);
    }

    /**
     * Get send content by UUID
     *
     * Returns the stored content (HTML, text, headers, and raw) of a send by its UUID.
     *
     * GET /api/console/sends/uuid/{uuid}/content
     *
     * @throws HyvorApiException
     */
    public function getContent(string $uuid, ?RequestOptions $options = null): SendContent
    {
        $result = $this->client->request('GET', $this->client->path('/api/console/sends/uuid/' . rawurlencode($uuid) . '/content'), null, $options);

        return $this->client->transport->denormalize($result, SendContent::class);
    }
}
