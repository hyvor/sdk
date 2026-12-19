<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

final class PostsGetPostVariantResponse
{
    public function __construct(
        public readonly PostVariant $variant,
        /** @var array<string, mixed> */
        public readonly array $document,
    ) {
    }
}
