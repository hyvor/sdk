import type { RenderTemplateInput, Template, TemplatesPreviewResponse, UpdateTemplateInput } from '../Dto.js';
import type { Newsletter } from '../Newsletter.js';
import type { RequestOptions } from '@hyvor/sdk-core';

/**
 * `client.newsletter(newsletterId).templates`
 */
export class TemplatesResource {
    constructor(private readonly client: Newsletter) {
    }

    /**
     * Get the newsletter template
     *
     * Get the email template of the newsletter. If the newsletter has not customized its template yet, returns the default template string instead of a template object.
     *
     * GET /api/console/templates
     */
    async get(options?: RequestOptions): Promise<Template> {
        const result = await this.client.request('GET', this.client.path('/api/console/templates'), null, options);

        return this.client.transport.denormalize<Template>(result);
    }

    /**
     * Update the newsletter template
     *
     * Updates (or creates, if none exists) the email template of the newsletter.
     *
     * PATCH /api/console/templates
     */
    async update(data: UpdateTemplateInput, options?: RequestOptions): Promise<Template> {
        const result = await this.client.request('PATCH', this.client.path('/api/console/templates'), data, options);

        return this.client.transport.denormalize<Template>(result);
    }

    /**
     * Render a template preview
     *
     * Renders the given (or the newsletter's current) email template to HTML, using sample content.
     *
     * POST /api/console/templates/render
     */
    async preview(data: RenderTemplateInput, options?: RequestOptions): Promise<TemplatesPreviewResponse> {
        const result = await this.client.request('POST', this.client.path('/api/console/templates/render'), data, options);

        return this.client.transport.denormalize<TemplatesPreviewResponse>(result);
    }
}
