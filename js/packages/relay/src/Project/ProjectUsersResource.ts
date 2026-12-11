import type { CreateProjectUserInput, ProjectUser } from '../Dto.js';
import type { Project } from '../Project.js';
import type { RequestOptions } from '@hyvor/sdk-core';

/**
 * `client.project(projectId).projectUsers`
 */
export class ProjectUsersResource {
    constructor(private readonly client: Project) {
    }

    /**
     * Get all project users
     *
     * Returns all users that have access to the project.
     *
     * GET /api/console/project-users
     */
    async list(options?: RequestOptions): Promise<ProjectUser[]> {
        const result = await this.client.request('GET', this.client.path('/api/console/project-users'), null, options);

        return this.client.transport.denormalizeList<ProjectUser>(result);
    }

    /**
     * Add a user to the project
     *
     * Adds an existing user to the project with the given scopes.
     *
     * POST /api/console/project-users
     */
    async create(data: CreateProjectUserInput, options?: RequestOptions): Promise<ProjectUser> {
        const result = await this.client.request('POST', this.client.path('/api/console/project-users'), data, options);

        return this.client.transport.denormalize<ProjectUser>(result);
    }

    /**
     * Remove all users from the project
     *
     * Removes all project users except the owner.
     *
     * DELETE /api/console/project-users
     */
    async deleteAll(options?: RequestOptions): Promise<void> {
        await this.client.request('DELETE', this.client.path('/api/console/project-users'), null, options);
    }

    /**
     * Remove a user from the project
     *
     * Removes a single user from the project.
     *
     * DELETE /api/console/project-users/{id}
     */
    async delete(id: number, options?: RequestOptions): Promise<void> {
        await this.client.request('DELETE', this.client.path(`/api/console/project-users/${id}`), null, options);
    }
}
