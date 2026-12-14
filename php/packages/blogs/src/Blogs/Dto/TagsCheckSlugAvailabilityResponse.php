<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

final class TagsCheckSlugAvailabilityResponse
{
    public function __construct(
        public readonly bool $available,
    ) {
    }
}
