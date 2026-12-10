<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

final class Tag
{
    public function __construct(
        public readonly int $id,
        public readonly int $created_at,
        public readonly int $updated_at,
        public readonly bool $is_private,
        public readonly string $slug,
        public readonly int $posts_count,
        public readonly ?string $code_head,
        public readonly ?string $code_foot,
        /** @var TagVariant[] */
        public readonly array $variants,
    ) {
    }
}
