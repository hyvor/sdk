import type { Blog } from '../Blog.js';
import type { CreateLanguageInput, Language, UpdateLanguageInput } from '../Dto.js';
import type { RequestOptions } from '@hyvor/sdk-core';

/**
 * `client.blog(subdomain).languages`
 */
export class LanguagesResource {
    constructor(private readonly client: Blog) {
    }

    /**
     * List languages
     *
     * Returns all languages of the blog.
     *
     * GET /languages
     */
    async list(options?: RequestOptions): Promise<Language[]> {
        const result = await this.client.request('GET', this.client.path('/languages'), null, options);

        return this.client.transport.denormalizeList<Language>(result);
    }

    /**
     * Create a language
     *
     * Adds a new language to the blog.
     *
     * POST /language
     */
    async create(data: CreateLanguageInput, options?: RequestOptions): Promise<Language> {
        const result = await this.client.request('POST', this.client.path('/language'), data, options);

        return this.client.transport.denormalize<Language>(result);
    }

    /**
     * Delete a language
     *
     * Deletes a language and its content variants. The primary language cannot be deleted.
     *
     * DELETE /language/{id}
     */
    async delete(id: number, options?: RequestOptions): Promise<void> {
        await this.client.request('DELETE', this.client.path(`/language/${id}`), null, options);
    }

    /**
     * Update a language
     *
     * Updates a language of the blog.
     *
     * PATCH /language/{id}
     */
    async update(id: number, data: UpdateLanguageInput, options?: RequestOptions): Promise<Language> {
        const result = await this.client.request('PATCH', this.client.path(`/language/${id}`), data, options);

        return this.client.transport.denormalize<Language>(result);
    }
}
