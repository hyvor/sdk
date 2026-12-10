<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

enum CacheClearType: string
{
    case ALL = 'all';
    case TEMPLATE = 'template';
    case PATHS = 'paths';
}
