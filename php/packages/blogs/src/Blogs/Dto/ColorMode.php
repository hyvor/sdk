<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

enum ColorMode: string
{
    case LIGHT = 'light';
    case DARK = 'dark';
    case BOTH = 'both';
}
