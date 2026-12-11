<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

final class UserVariant
{
    public function __construct(
        public readonly int $user_id,
        public readonly int $language_id,
        public readonly string $url,
        public readonly ?string $name,
        public readonly ?string $bio,
        public readonly ?string $location,
    ) {
    }
}
