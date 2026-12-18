<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Post;

use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\Http\Transport;
use Hyvor\Sdk\Post\Dto\Newsletter as DtoNewsletter;
use Hyvor\Sdk\Post\Newsletter\ApiKeysResource;
use Hyvor\Sdk\Post\Newsletter\ExportsResource;
use Hyvor\Sdk\Post\Newsletter\ImportsResource;
use Hyvor\Sdk\Post\Newsletter\IssuesResource;
use Hyvor\Sdk\Post\Newsletter\ListsResource;
use Hyvor\Sdk\Post\Newsletter\MediaResource;
use Hyvor\Sdk\Post\Newsletter\SendingProfilesResource;
use Hyvor\Sdk\Post\Newsletter\SubscriberMetadataResource;
use Hyvor\Sdk\Post\Newsletter\SubscribersResource;
use Hyvor\Sdk\Post\Newsletter\TemplatesResource;
use Hyvor\Sdk\Post\Newsletter\UsersResource;
use Hyvor\Sdk\RequestOptions;

/**
 * Resource-level access to a single newsletter, accessible via
 * `$client->newsletter($newsletterId)`.
 *
 * Authenticated either with the client's org-level auth (a cloud API
 * key or token provider, which must have access to this newsletter), or
 * with a resource-level API key, passed as `$apiKey`.
 */
final class Newsletter
{
    public readonly ApiKeysResource $api_keys;
    public readonly ExportsResource $exports;
    public readonly ImportsResource $imports;
    public readonly IssuesResource $issues;
    public readonly ListsResource $lists;
    public readonly MediaResource $media;
    public readonly SendingProfilesResource $sending_profiles;
    public readonly SubscriberMetadataResource $subscriber_metadata;
    public readonly SubscribersResource $subscribers;
    public readonly TemplatesResource $templates;
    public readonly UsersResource $users;
    /** @var array<string, string> */
    private readonly array $resourceHeaders;

    /**
     * @param array<string, string> $headers Default headers merged into
     *  every request made through this client and its sub-resources.
     */
    public function __construct(
        public readonly Transport $transport,
        private readonly int|string $newsletterId,
        private readonly ?string $apiKey = null,
        private readonly array $headers = [],
    ) {
        $this->resourceHeaders = ['X-Newsletter-Id' => (string) $newsletterId, ...$headers];

        $this->api_keys = new ApiKeysResource($this);
        $this->exports = new ExportsResource($this);
        $this->imports = new ImportsResource($this);
        $this->issues = new IssuesResource($this);
        $this->lists = new ListsResource($this);
        $this->media = new MediaResource($this);
        $this->sending_profiles = new SendingProfilesResource($this);
        $this->subscriber_metadata = new SubscriberMetadataResource($this);
        $this->subscribers = new SubscribersResource($this);
        $this->templates = new TemplatesResource($this);
        $this->users = new UsersResource($this);
    }

    public function path(string $suffix = ''): string
    {
        return $suffix;
    }

    /**
     * @param array<mixed>|null $jsonBody
     * @return array<mixed>
     *
     * @throws HyvorApiException
     */
    public function request(
        string $method,
        string $path,
        ?array $jsonBody = null,
        ?RequestOptions $options = null,
    ): array {
        return $this->transport->request($method, $path, $jsonBody, $options, $this->apiKey, $this->resourceHeaders);
    }

    /**
     * Get the current newsletter
     *
     * Get the current newsletter, as resolved from the API key used to authenticate the request.
     *
     * GET /api/console/newsletter
     *
     * @throws HyvorApiException
     */
    public function get(?RequestOptions $options = null): DtoNewsletter
    {
        $result = $this->request('GET', $this->path('/api/console/newsletter'), null, $options);

        return $this->transport->denormalize($result, DtoNewsletter::class);
    }

    /**
     * Delete the current newsletter
     *
     * Deletes the current newsletter, as resolved from the API key used to authenticate the request.
     *
     * DELETE /api/console/newsletter
     *
     * @throws HyvorApiException
     */
    public function delete(?RequestOptions $options = null): void
    {
        $this->request('DELETE', $this->path('/api/console/newsletter'), null, $options);
    }

    /**
     * Update the current newsletter
     *
     * Updates the current newsletter, as resolved from the API key used to authenticate the request.
     *
     * PATCH /api/console/newsletter
     *
     * @param array{
     *     name: string,
     *     subdomain: string,
     *     id: int,
     *     created_at: int,
     *     language_code?: string|null,
     *     is_rtl: bool,
     *     metadata: array<string, string>,
     *     address?: string|null,
     *     unsubscribe_text?: string|null,
     *     branding?: bool,
     *     template_color_accent?: string|null,
     *     template_color_accent_text?: string|null,
     *     template_color_background?: string|null,
     *     template_color_background_text?: string|null,
     *     template_color_box?: string|null,
     *     template_color_box_text?: string|null,
     *     template_box_shadow?: string|null,
     *     template_box_radius?: string|null,
     *     template_box_border?: string|null,
     *     template_font_family?: string|null,
     *     template_font_size?: string|null,
     *     template_font_weight?: string|null,
     *     template_font_weight_heading?: string|null,
     *     template_font_line_height?: string|null,
     *     form_title?: string|null,
     *     form_description?: string|null,
     *     form_footer_text?: string|null,
     *     form_button_text?: string|null,
     *     form_success_message?: string|null,
     *     form_width?: int|null,
     *     form_custom_css?: string|null,
     *     form_color_light_text?: string|null,
     *     form_color_light_text_light?: string|null,
     *     form_color_light_accent?: string|null,
     *     form_color_light_accent_text?: string|null,
     *     form_color_light_input?: string|null,
     *     form_color_light_input_text?: string|null,
     *     form_light_input_box_shadow?: string|null,
     *     form_light_input_border?: string|null,
     *     form_light_border_radius?: int|null,
     *     form_color_dark_text?: string|null,
     *     form_color_dark_text_light?: string|null,
     *     form_color_dark_accent?: string|null,
     *     form_color_dark_accent_text?: string|null,
     *     form_color_dark_input?: string|null,
     *     form_color_dark_input_text?: string|null,
     *     form_dark_input_box_shadow?: string|null,
     *     form_dark_input_border?: string|null,
     *     form_dark_border_radius?: int|null,
     *     form_default_color_palette?: 'light'|'dark'|'os',
     *     form_input_border_radius?: int,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function update(array $data, ?RequestOptions $options = null): DtoNewsletter
    {
        $result = $this->request('PATCH', $this->path('/api/console/newsletter'), $data, $options);

        return $this->transport->denormalize($result, DtoNewsletter::class);
    }
}
