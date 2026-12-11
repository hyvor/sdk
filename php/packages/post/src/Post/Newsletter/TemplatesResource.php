<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Post\Newsletter;

use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\Post\Dto\Template;
use Hyvor\Sdk\Post\Dto\TemplatesPreviewResponse;
use Hyvor\Sdk\Post\Newsletter;
use Hyvor\Sdk\RequestOptions;

/**
 * `$client->newsletter($newsletterId)->templates`
 */
final class TemplatesResource
{
    public function __construct(private readonly Newsletter $client)
    {
    }

    /**
     * Get the newsletter template
     *
     * Get the email template of the newsletter. If the newsletter has not customized its template yet, returns the default template string instead of a template object.
     *
     * GET /api/console/templates
     *
     * @throws HyvorApiException
     */
    public function get(?RequestOptions $options = null): Template
    {
        $result = $this->client->request('GET', $this->client->path('/api/console/templates'), null, $options);

        return $this->client->transport->denormalize($result, Template::class);
    }

    /**
     * Update the newsletter template
     *
     * Updates (or creates, if none exists) the email template of the newsletter.
     *
     * PATCH /api/console/templates
     *
     * @param array{
     *     template?: string|null,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function update(array $data, ?RequestOptions $options = null): Template
    {
        $result = $this->client->request('PATCH', $this->client->path('/api/console/templates'), $data, $options);

        return $this->client->transport->denormalize($result, Template::class);
    }

    /**
     * Render a template preview
     *
     * Renders the given (or the newsletter's current) email template to HTML, using sample content.
     *
     * POST /api/console/templates/render
     *
     * @param array{
     *     template?: string|null,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function preview(array $data, ?RequestOptions $options = null): TemplatesPreviewResponse
    {
        $result = $this->client->request('POST', $this->client->path('/api/console/templates/render'), $data, $options);

        return $this->client->transport->denormalize($result, TemplatesPreviewResponse::class);
    }
}
