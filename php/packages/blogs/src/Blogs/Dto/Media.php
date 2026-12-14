<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

final class Media
{
    public function __construct(
        public readonly int $id,
        public readonly ?int $post_id,
        public readonly int $uploaded_at,
        public readonly string $url,
        public readonly string $name,
        public readonly string $original_name,
        public readonly ?string $extension,
    ) {
    }
}
