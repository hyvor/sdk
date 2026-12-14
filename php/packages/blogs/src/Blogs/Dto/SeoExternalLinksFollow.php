<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

enum SeoExternalLinksFollow: string
{
    case FOLLOW = 'follow';
    case NOFOLLOW = 'nofollow';
}
