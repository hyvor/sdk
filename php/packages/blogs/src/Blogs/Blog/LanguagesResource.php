<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Blog;

use Hyvor\Sdk\Blogs\Blog;
use Hyvor\Sdk\Blogs\Dto\Language;
use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\RequestOptions;

/**
 * `$client->blog($subdomain)->languages`
 */
final class LanguagesResource
{
    public function __construct(private readonly Blog $client)
    {
    }

    /**
     * List languages
     *
     * Returns all languages of the blog.
     *
     * GET /languages
     *
     * @return Language[]
     *
     * @throws HyvorApiException
     */
    public function list(?RequestOptions $options = null): array
    {
        $result = $this->client->request('GET', $this->client->path('/languages'), null, $options);

        return $this->client->transport->denormalizeList($result, Language::class);
    }

    /**
     * Create a language
     *
     * Adds a new language to the blog.
     *
     * POST /language
     *
     * @param array{
     *     code: string,
     *     name: string,
     *     direction?: 'ltr'|'rtl',
     * } $data
     *
     * @throws HyvorApiException
     */
    public function create(array $data, ?RequestOptions $options = null): Language
    {
        $result = $this->client->request('POST', $this->client->path('/language'), $data, $options);

        return $this->client->transport->denormalize($result, Language::class);
    }

    /**
     * Delete a language
     *
     * Deletes a language and its content variants. The primary language cannot be deleted.
     *
     * DELETE /language/{id}
     *
     * @throws HyvorApiException
     */
    public function delete(int $id, ?RequestOptions $options = null): void
    {
        $this->client->request('DELETE', $this->client->path('/language/' . $id), null, $options);
    }

    /**
     * Update a language
     *
     * Updates a language of the blog.
     *
     * PATCH /language/{id}
     *
     * @param array{
     *     code?: string|null,
     *     name?: string|null,
     *     direction?: 'ltr'|'rtl'|null,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function update(int $id, array $data, ?RequestOptions $options = null): Language
    {
        $result = $this->client->request('PATCH', $this->client->path('/language/' . $id), $data, $options);

        return $this->client->transport->denormalize($result, Language::class);
    }
}
