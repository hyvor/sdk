<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

final class BlogList
{
    public function __construct(
        public readonly int $id,
        public readonly UserRole $role,
        public readonly bool $is_blocked,
        public readonly string $name,
        public readonly string $subdomain,
        public readonly BlogType $type,
        public readonly string $url,
        public readonly ?string $logo_url,
        public readonly int $posts_count,
        public readonly int $users_count,
    ) {
    }
}
