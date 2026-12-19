<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

final class PostVariantSummary
{
    public function __construct(
        public readonly int $id,
        public readonly int $language_id,
        public readonly PostVariantStatus $status,
        public readonly ?int $updated_at,
        public readonly ?int $content_updated_at,
        public readonly ?int $words,
        public readonly ?int $seo_score,
    ) {
    }
}
