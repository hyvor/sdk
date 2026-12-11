<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

final class Navigation
{
    public function __construct(
        public readonly int $id,
        public readonly int $created_at,
        public readonly string $url,
        public readonly NavigationType $type,
        public readonly int $sort,
        /** @var NavigationVariant[] */
        public readonly array $variants,
    ) {
    }
}
