<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Blog;

use Hyvor\Sdk\Blogs\Blog;
use Hyvor\Sdk\Blogs\Dto\Webhook;
use Hyvor\Sdk\Blogs\Dto\WebhookDelivery;
use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\Http\QueryString;
use Hyvor\Sdk\RequestOptions;

/**
 * `$client->blog($subdomain)->webhooks`
 */
final class WebhooksResource
{
    public function __construct(private readonly Blog $client)
    {
    }

    /**
     * List webhooks
     *
     * Returns the webhooks of the blog.
     *
     * GET /webhooks
     *
     * @return Webhook[]
     *
     * @throws HyvorApiException
     */
    public function list(?RequestOptions $options = null): array
    {
        $result = $this->client->request('GET', $this->client->path('/webhooks'), null, $options);

        return $this->client->transport->denormalizeList($result, Webhook::class);
    }

    /**
     * Create a webhook
     *
     * Creates a webhook that is called when the selected events occur.
     *
     * POST /webhook
     *
     * @param array{
     *     url: string,
     *     events: list<'blog.updated'|'post.created'|'post.updated'|'post.deleted'|'post.variant.published'|'post.variant.unpublished'|'tag.created'|'tag.updated'|'tag.deleted'|'user.created'|'user.updated'|'user.deleted'|'media.created'|'media.deleted'|'navigation.changed'|'routes.changed'|'languages.changed'|'cache.single'|'cache.templates'|'cache.all'>,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function create(array $data, ?RequestOptions $options = null): Webhook
    {
        $result = $this->client->request('POST', $this->client->path('/webhook'), $data, $options);

        return $this->client->transport->denormalize($result, Webhook::class);
    }

    /**
     * Delete a webhook
     *
     * Deletes a webhook.
     *
     * DELETE /webhook/{id}
     *
     * @throws HyvorApiException
     */
    public function delete(int $id, ?RequestOptions $options = null): void
    {
        $this->client->request('DELETE', $this->client->path('/webhook/' . $id), null, $options);
    }

    /**
     * Update a webhook
     *
     * Updates a webhook.
     *
     * PATCH /webhook/{id}
     *
     * @param array{
     *     url?: string|null,
     *     events?: list<'blog.updated'|'post.created'|'post.updated'|'post.deleted'|'post.variant.published'|'post.variant.unpublished'|'tag.created'|'tag.updated'|'tag.deleted'|'user.created'|'user.updated'|'user.deleted'|'media.created'|'media.deleted'|'navigation.changed'|'routes.changed'|'languages.changed'|'cache.single'|'cache.templates'|'cache.all'>|null,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function update(int $id, array $data, ?RequestOptions $options = null): Webhook
    {
        $result = $this->client->request('PATCH', $this->client->path('/webhook/' . $id), $data, $options);

        return $this->client->transport->denormalize($result, Webhook::class);
    }

    /**
     * List webhook deliveries
     *
     * Returns the recent webhook deliveries of the blog.
     *
     * GET /webhook-deliveries
     *
     * @param array{
     *     webhook_id?: int|null,
     *     limit?: int,
     *     offset?: int,
     * } $query
     *
     * @return WebhookDelivery[]
     *
     * @throws HyvorApiException
     */
    public function listDeliveries(array $query = [], ?RequestOptions $options = null): array
    {
        $result = $this->client->request('GET', $this->client->path('/webhook-deliveries') . QueryString::build($query), null, $options);

        return $this->client->transport->denormalizeList($result, WebhookDelivery::class);
    }
}
