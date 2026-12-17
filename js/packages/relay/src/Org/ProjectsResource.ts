import type { CreateProjectInput, ProjectUser } from '../Dto.js';
import type { RequestOptions, Transport } from '@hyvor/sdk-core';

/**
 * `client.org.projects`
 */
export class ProjectsResource {
    constructor(private readonly transport: Transport) {
    }

    /**
     * Create a project
     *
     * Creates a new project in the current organization and adds the authenticated user to it.
     *
     * POST /api/console/projects
     */
    async create(data: CreateProjectInput, options?: RequestOptions): Promise<ProjectUser> {
        const result = await this.transport.request('POST', '/api/console/projects', data, options);

        return this.transport.denormalize<ProjectUser>(result);
    }
}
