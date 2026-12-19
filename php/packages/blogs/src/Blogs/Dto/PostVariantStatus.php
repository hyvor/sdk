<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

enum PostVariantStatus: string
{
    case PUBLISHED = 'published';
    case DRAFT = 'draft';
    case SCHEDULED = 'scheduled';
}
