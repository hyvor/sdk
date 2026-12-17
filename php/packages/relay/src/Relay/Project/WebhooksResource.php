<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Relay\Project;

use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\Http\QueryString;
use Hyvor\Sdk\Relay\Dto\Webhook;
use Hyvor\Sdk\Relay\Dto\WebhookDelivery;
use Hyvor\Sdk\Relay\Project;
use Hyvor\Sdk\RequestOptions;

/**
 * `$client->project($apiKey)->webhooks`
 */
final class WebhooksResource
{
    public function __construct(private readonly Project $client)
    {
    }

    /**
     * Get all webhooks
     *
     * Returns all webhooks configured for the project, including their secrets.
     *
     * GET /api/console/webhooks
     *
     * @return Webhook[]
     *
     * @throws HyvorApiException
     */
    public function list(?RequestOptions $options = null): array
    {
        $result = $this->client->request('GET', $this->client->path('/api/console/webhooks'), null, $options);

        return $this->client->transport->denormalizeList($result, Webhook::class);
    }

    /**
     * Create a webhook
     *
     * Creates a new webhook for the project and returns its signing secret.
     *
     * POST /api/console/webhooks
     *
     * @param array{
     *     url: string,
     *     description: string,
     *     events: list<string>,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function create(array $data, ?RequestOptions $options = null): Webhook
    {
        $result = $this->client->request('POST', $this->client->path('/api/console/webhooks'), $data, $options);

        return $this->client->transport->denormalize($result, Webhook::class);
    }

    /**
     * Delete a webhook
     *
     * Permanently deletes a webhook.
     *
     * DELETE /api/console/webhooks/{id}
     *
     * @throws HyvorApiException
     */
    public function delete(int $id, ?RequestOptions $options = null): void
    {
        $this->client->request('DELETE', $this->client->path('/api/console/webhooks/' . $id), null, $options);
    }

    /**
     * Update a webhook
     *
     * Updates the URL, description, or events of a webhook.
     *
     * PATCH /api/console/webhooks/{id}
     *
     * @param array{
     *     url: string,
     *     description: string,
     *     events: list<string>,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function update(int $id, array $data, ?RequestOptions $options = null): Webhook
    {
        $result = $this->client->request('PATCH', $this->client->path('/api/console/webhooks/' . $id), $data, $options);

        return $this->client->transport->denormalize($result, Webhook::class);
    }

    /**
     * Get webhook deliveries
     *
     * Returns delivery attempts for webhooks of the project.
     *
     * GET /api/console/webhooks/deliveries
     *
     * @param array{
     *     webhook_id?: int|null,
     * } $query
     *
     * @return WebhookDelivery[]
     *
     * @throws HyvorApiException
     */
    public function listDeliveries(array $query = [], ?RequestOptions $options = null): array
    {
        $result = $this->client->request('GET', $this->client->path('/api/console/webhooks/deliveries') . QueryString::build($query), null, $options);

        return $this->client->transport->denormalizeList($result, WebhookDelivery::class);
    }
}
