<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

final class BlogVariant
{
    public function __construct(
        public readonly int $id,
        public readonly int $language_id,
        public readonly ?string $name,
        public readonly ?string $description,
    ) {
    }
}
