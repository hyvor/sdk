<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

final class PostsCheckSlugAvailabilityResponse
{
    public function __construct(
        public readonly bool $available,
    ) {
    }
}
