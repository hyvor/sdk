<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Relay\Project;

use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\Relay\Dto\ProjectUser;
use Hyvor\Sdk\Relay\Project;
use Hyvor\Sdk\RequestOptions;

/**
 * `$client->project($projectId)->project_users`
 */
final class ProjectUsersResource
{
    public function __construct(private readonly Project $client)
    {
    }

    /**
     * Get all project users
     *
     * Returns all users that have access to the project.
     *
     * GET /api/console/project-users
     *
     * @return ProjectUser[]
     *
     * @throws HyvorApiException
     */
    public function list(?RequestOptions $options = null): array
    {
        $result = $this->client->request('GET', $this->client->path('/api/console/project-users'), null, $options);

        return $this->client->transport->denormalizeList($result, ProjectUser::class);
    }

    /**
     * Add a user to the project
     *
     * Adds an existing user to the project with the given scopes.
     *
     * POST /api/console/project-users
     *
     * @param array{
     *     user_id: int,
     *     scopes: list<string>,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function create(array $data, ?RequestOptions $options = null): ProjectUser
    {
        $result = $this->client->request('POST', $this->client->path('/api/console/project-users'), $data, $options);

        return $this->client->transport->denormalize($result, ProjectUser::class);
    }

    /**
     * Remove all users from the project
     *
     * Removes all project users except the owner.
     *
     * DELETE /api/console/project-users
     *
     * @throws HyvorApiException
     */
    public function deleteAll(?RequestOptions $options = null): void
    {
        $this->client->request('DELETE', $this->client->path('/api/console/project-users'), null, $options);
    }

    /**
     * Remove a user from the project
     *
     * Removes a single user from the project.
     *
     * DELETE /api/console/project-users/{id}
     *
     * @throws HyvorApiException
     */
    public function delete(int $id, ?RequestOptions $options = null): void
    {
        $this->client->request('DELETE', $this->client->path('/api/console/project-users/' . $id), null, $options);
    }
}
