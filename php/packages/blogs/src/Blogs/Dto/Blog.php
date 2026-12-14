<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

final class Blog
{
    public function __construct(
        public readonly int $id,
        public readonly int $created_at,
        public readonly bool $is_blocked,
        public readonly ?int $theme_version_id,
        public readonly string $subdomain,
        public readonly BlogType $type,
        public readonly BlogHostingAt $hosting_at,
        public readonly ?string $hosting_domain,
        public readonly ?string $hosting_url,
        public readonly bool $hosting_redirect_subdomain,
        public readonly string $url,
        public readonly ?string $logo_url,
        public readonly ?string $cover_url,
        public readonly ?string $icon_url,
        public readonly bool $embeddable,
        public readonly ?string $embedding_domains,
        public readonly ?string $social_facebook,
        public readonly ?string $social_twitter,
        public readonly ?string $social_linkedin,
        public readonly ?string $social_youtube,
        public readonly ?string $social_tiktok,
        public readonly ?string $social_instagram,
        public readonly ?string $social_github,
        public readonly ?string $code_head,
        public readonly ?string $code_foot,
        public readonly bool $seo_indexing,
        public readonly ?string $seo_robots_txt,
        public readonly bool $seo_rich_schema,
        public readonly SeoExternalLinksFollow $seo_external_links_follow,
        public readonly ?string $comments_code,
        public readonly ?string $newsletter_code,
        public readonly ColorMode $color_modes,
        public readonly ColorModeDefault $color_mode_default,
        public readonly bool $syntax_on,
        public readonly bool $syntax_line_numbers,
        public readonly ?string $syntax_theme,
        public readonly bool $heading_anchors,
        public readonly bool $flashload,
        public readonly bool $link_analysis_enabled,
        public readonly LinkAnalysisEmailReport $link_analysis_email_report,
        public readonly AiModel $ai_model,
        public readonly bool $ai_translation_enabled,
        public readonly bool $ai_agent,
        /** @var BlogVariant[] */
        public readonly array $variants,
    ) {
    }
}
