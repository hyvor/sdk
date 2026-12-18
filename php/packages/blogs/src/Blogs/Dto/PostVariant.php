<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

final class PostVariant
{
    public function __construct(
        public readonly int $id,
        public readonly int $language_id,
        public readonly ?string $slug,
        public readonly PostVariantStatus $status,
        public readonly string $url,
        public readonly ?string $content,
        public readonly ?string $title,
        public readonly ?string $description,
        public readonly ?int $content_updated_at,
        public readonly ?int $published_at,
        public readonly ?string $seo_primary_keyword,
        /** @var string[] */
        public readonly array $seo_secondary_keywords,
        /** @var array<string, mixed> */
        public readonly array $link_analysis,
        public readonly ?int $seo_score,
    ) {
    }
}
