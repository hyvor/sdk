<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

final class Redirect
{
    public function __construct(
        public readonly int $id,
        public readonly int $created_at,
        public readonly bool $dynamic,
        public readonly string $path,
        public readonly string $to,
        public readonly RedirectType $type,
    ) {
    }
}
