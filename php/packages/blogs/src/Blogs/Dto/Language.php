<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

final class Language
{
    public function __construct(
        public readonly int $id,
        public readonly string $code,
        public readonly string $name,
        public readonly bool $is_primary,
        public readonly LanguageDirection $direction,
    ) {
    }
}
