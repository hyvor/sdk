<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

final class BlogsCreateResponse
{
    public function __construct(
        public readonly BlogList $blog,
        /** @var string[] */
        public readonly array $warnings,
        /** @var array<string, mixed>|null */
        public readonly ?array $resolved_license,
    ) {
    }
}
