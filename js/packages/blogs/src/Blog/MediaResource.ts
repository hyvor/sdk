import type { Blog } from '../Blog.js';
import type { Media, UpdateMediaInput, UploadMediaFromUrlInput } from '../Dto.js';
import { buildQueryString, type RequestOptions, type UploadedFile } from '@hyvor/sdk-core';

/**
 * `client.blog(subdomain).media`
 */
export class MediaResource {
    constructor(private readonly client: Blog) {
    }

    /**
     * List media
     *
     * Returns the media files of the blog.
     *
     * GET /media
     */
    async list(query: { limit?: number; offset?: number; search?: string | null; extensions?: string[] | null; type?: string | null } = {}, options?: RequestOptions): Promise<Media[]> {
        const result = await this.client.request('GET', this.client.path('/media') + buildQueryString(query), null, options);

        return this.client.transport.denormalizeList<Media>(result);
    }

    /**
     * Upload a file
     *
     * Uploads a file to the blog media library. Send the request as `multipart/form-data` with the `file` field, and optionally `post_id` and `name`.
     *
     * POST /media
     */
    async upload(data: { file: UploadedFile; post_id?: number; name?: string }, options?: RequestOptions): Promise<Media> {
        const result = await this.client.requestMultipart('POST', this.client.path('/media'), { post_id: data.post_id, name: data.name }, { file: data.file }, options);

        return this.client.transport.denormalize<Media>(result);
    }

    /**
     * Upload a file from a URL
     *
     * Downloads a file from the given URL and adds it to the blog media library.
     *
     * POST /media/from-url
     */
    async uploadFromUrl(data: UploadMediaFromUrlInput, options?: RequestOptions): Promise<Media> {
        const result = await this.client.request('POST', this.client.path('/media/from-url'), data, options);

        return this.client.transport.denormalize<Media>(result);
    }

    /**
     * Delete media
     *
     * Permanently deletes a media file.
     *
     * DELETE /media/{id}
     */
    async delete(id: number, options?: RequestOptions): Promise<void> {
        await this.client.request('DELETE', this.client.path(`/media/${id}`), null, options);
    }

    /**
     * Update media
     *
     * Updates the details of a media file, such as its name.
     *
     * PATCH /media/{id}
     */
    async update(id: number, data: UpdateMediaInput, options?: RequestOptions): Promise<Media> {
        const result = await this.client.request('PATCH', this.client.path(`/media/${id}`), data, options);

        return this.client.transport.denormalize<Media>(result);
    }
}
