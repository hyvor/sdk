import type { Newsletter as Newsletter2, UpdateNewsletterInput } from './Dto.js';
import { ApiKeysResource } from './Newsletter/ApiKeysResource.js';
import { ExportsResource } from './Newsletter/ExportsResource.js';
import { ImportsResource } from './Newsletter/ImportsResource.js';
import { IssuesResource } from './Newsletter/IssuesResource.js';
import { ListsResource } from './Newsletter/ListsResource.js';
import { MediaResource } from './Newsletter/MediaResource.js';
import { SendingProfilesResource } from './Newsletter/SendingProfilesResource.js';
import { SubscriberMetadataResource } from './Newsletter/SubscriberMetadataResource.js';
import { SubscribersResource } from './Newsletter/SubscribersResource.js';
import { TemplatesResource } from './Newsletter/TemplatesResource.js';
import { UsersResource } from './Newsletter/UsersResource.js';
import type { RequestOptions, Transport } from '@hyvor/sdk-core';

/**
 * Resource-level access to a single newsletter, accessible via
 * `client.newsletter(newsletterId)`.
 *
 * Authenticated either with the client's org-level auth (a cloud API
 * key or token provider, which must have access to this newsletter), or
 * with a resource-level API key, passed as `apiKey`.
 */
export class Newsletter {
    readonly apiKeys: ApiKeysResource;
    readonly exports: ExportsResource;
    readonly imports: ImportsResource;
    readonly issues: IssuesResource;
    readonly lists: ListsResource;
    readonly media: MediaResource;
    readonly sendingProfiles: SendingProfilesResource;
    readonly subscriberMetadata: SubscriberMetadataResource;
    readonly subscribers: SubscribersResource;
    readonly templates: TemplatesResource;
    readonly users: UsersResource;
    private readonly resourceHeaders: Record<string, string>;

    constructor(
        readonly transport: Transport,
        private readonly newsletterId: number | string,
        private readonly apiKey: string | null = null,
        private readonly headers: Record<string, string> = {},
    ) {
        this.resourceHeaders = { 'X-Newsletter-Id': String(newsletterId), ...headers };

        this.apiKeys = new ApiKeysResource(this);
        this.exports = new ExportsResource(this);
        this.imports = new ImportsResource(this);
        this.issues = new IssuesResource(this);
        this.lists = new ListsResource(this);
        this.media = new MediaResource(this);
        this.sendingProfiles = new SendingProfilesResource(this);
        this.subscriberMetadata = new SubscriberMetadataResource(this);
        this.subscribers = new SubscribersResource(this);
        this.templates = new TemplatesResource(this);
        this.users = new UsersResource(this);
    }

    path(suffix: string = ''): string {
        return suffix;
    }

    async request(method: string, path: string, jsonBody: unknown = null, options?: RequestOptions, idempotent: boolean = false): Promise<unknown> {
        return this.transport.request(method, path, jsonBody, options, this.apiKey, this.resourceHeaders, idempotent);
    }

    /**
     * Get the current newsletter
     *
     * Get the current newsletter, as resolved from the API key used to authenticate the request.
     *
     * GET /api/console/newsletter
     */
    async get(options?: RequestOptions): Promise<Newsletter2> {
        const result = await this.request('GET', this.path('/api/console/newsletter'), null, options);

        return this.transport.denormalize<Newsletter2>(result);
    }

    /**
     * Delete the current newsletter
     *
     * Deletes the current newsletter, as resolved from the API key used to authenticate the request.
     *
     * DELETE /api/console/newsletter
     */
    async delete(options?: RequestOptions): Promise<void> {
        await this.request('DELETE', this.path('/api/console/newsletter'), null, options);
    }

    /**
     * Update the current newsletter
     *
     * Updates the current newsletter, as resolved from the API key used to authenticate the request.
     *
     * PATCH /api/console/newsletter
     */
    async update(data: UpdateNewsletterInput, options?: RequestOptions): Promise<Newsletter2> {
        const result = await this.request('PATCH', this.path('/api/console/newsletter'), data, options);

        return this.transport.denormalize<Newsletter2>(result);
    }
}
