<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

final class UsersListResponse
{
    public function __construct(
        /** @var User[] */
        public readonly array $users,
        public readonly int $used,
    ) {
    }
}
