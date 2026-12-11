<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

final class PostList
{
    public function __construct(
        public readonly int $id,
        public readonly int $created_at,
        public readonly int $updated_at,
        public readonly ?int $published_at,
        public readonly bool $is_featured,
        public readonly bool $is_page,
        public readonly ?string $slug,
        public readonly ?string $url,
        public readonly ?string $title,
        /** @var array<string, mixed> */
        public readonly array $link_analysis,
        /** @var PostVariantSummary[] */
        public readonly array $variants,
        /** @var array<string, mixed>[] */
        public readonly array $tags,
        /** @var array<string, mixed>[] */
        public readonly array $authors,
    ) {
    }
}
