<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

final class Post
{
    public function __construct(
        public readonly int $id,
        public readonly string $preview_id,
        public readonly int $created_at,
        public readonly int $updated_at,
        public readonly bool $is_featured,
        public readonly bool $is_page,
        public readonly ?string $featured_image_url,
        public readonly ?string $canonical_url,
        public readonly ?string $code_head,
        public readonly ?string $code_foot,
        /** @var PostVariantSummary[] */
        public readonly array $variants,
        /** @var Tag[] */
        public readonly array $tags,
        /** @var User[] */
        public readonly array $authors,
    ) {
    }
}
