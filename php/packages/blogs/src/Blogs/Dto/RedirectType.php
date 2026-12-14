<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

enum RedirectType: string
{
    case PERMANENT = 'permanent';
    case TEMPORARY = 'temporary';
}
