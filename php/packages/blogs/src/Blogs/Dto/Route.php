<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

final class Route
{
    public function __construct(
        public readonly int $id,
        public readonly string $name,
        public readonly string $match,
        public readonly string $template,
        public readonly ?string $posts_filter,
        public readonly ?string $content_type,
        public readonly bool $is_enabled,
    ) {
    }
}
