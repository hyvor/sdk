<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Blog;

use Hyvor\Sdk\Blogs\Blog;
use Hyvor\Sdk\Blogs\Dto\Media;
use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\Http\QueryString;
use Hyvor\Sdk\Http\UploadedFile;
use Hyvor\Sdk\RequestOptions;

/**
 * `$client->blog($subdomain)->media`
 */
final class MediaResource
{
    public function __construct(private readonly Blog $client)
    {
    }

    /**
     * List media
     *
     * Returns the media files of the blog.
     *
     * GET /media
     *
     * @param array{
     *     limit?: int,
     *     offset?: int,
     *     search?: string|null,
     *     extensions?: list<string>|null,
     *     type?: string|null,
     * } $query
     *
     * @return Media[]
     *
     * @throws HyvorApiException
     */
    public function list(array $query = [], ?RequestOptions $options = null): array
    {
        $result = $this->client->request('GET', $this->client->path('/media') . QueryString::build($query), null, $options);

        return $this->client->transport->denormalizeList($result, Media::class);
    }

    /**
     * Upload a file
     *
     * Uploads a file to the blog media library. Send the request as `multipart/form-data` with the `file` field, and optionally `post_id` and `name`.
     *
     * POST /media
     *
     * @param array{
     *     file: UploadedFile,
     *     post_id?: int,
     *     name?: string,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function upload(array $data, ?RequestOptions $options = null): Media
    {
        $result = $this->client->requestMultipart('POST', $this->client->path('/media'), ['post_id' => $data['post_id'] ?? null, 'name' => $data['name'] ?? null], ['file' => $data['file']], $options);

        return $this->client->transport->denormalize($result, Media::class);
    }

    /**
     * Upload a file from a URL
     *
     * Downloads a file from the given URL and adds it to the blog media library.
     *
     * POST /media/from-url
     *
     * @param array{
     *     url: string,
     *     post_id?: int|null,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function uploadFromUrl(array $data, ?RequestOptions $options = null): Media
    {
        $result = $this->client->request('POST', $this->client->path('/media/from-url'), $data, $options);

        return $this->client->transport->denormalize($result, Media::class);
    }

    /**
     * Delete media
     *
     * Permanently deletes a media file.
     *
     * DELETE /media/{id}
     *
     * @throws HyvorApiException
     */
    public function delete(int $id, ?RequestOptions $options = null): void
    {
        $this->client->request('DELETE', $this->client->path('/media/' . $id), null, $options);
    }

    /**
     * Update media
     *
     * Updates the details of a media file, such as its name.
     *
     * PATCH /media/{id}
     *
     * @param array{
     *     name: string,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function update(int $id, array $data, ?RequestOptions $options = null): Media
    {
        $result = $this->client->request('PATCH', $this->client->path('/media/' . $id), $data, $options);

        return $this->client->transport->denormalize($result, Media::class);
    }
}
