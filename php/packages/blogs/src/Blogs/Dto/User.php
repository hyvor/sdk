<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

final class User
{
    public function __construct(
        public readonly int $id,
        public readonly int $created_at,
        public readonly int $updated_at,
        public readonly ?int $hyvor_user_id,
        public readonly UserStatus $status,
        public readonly UserRole $role,
        public readonly string $slug,
        public readonly int $posts_count,
        public readonly ?string $email,
        public readonly ?string $picture_url,
        public readonly ?string $website_url,
        public readonly ?string $social_facebook,
        public readonly ?string $social_twitter,
        public readonly ?string $social_linkedin,
        public readonly ?string $social_youtube,
        public readonly ?string $social_tiktok,
        public readonly ?string $social_instagram,
        public readonly ?string $social_github,
        /** @var UserVariant[] */
        public readonly array $variants,
    ) {
    }
}
