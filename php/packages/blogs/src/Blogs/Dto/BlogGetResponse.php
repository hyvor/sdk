<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

final class BlogGetResponse
{
    public function __construct(
        public readonly Blog $blog,
        /** @var array<string, mixed> */
        public readonly array $counts,
        /** @var User[] */
        public readonly array $users,
        /** @var Tag[] */
        public readonly array $tags,
        /** @var Language[] */
        public readonly array $languages,
        /** @var array<string, mixed> */
        public readonly array $integrations,
        /** @var string[] */
        public readonly array $scopes,
    ) {
    }
}
