<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

enum ColorModeDefault: string
{
    case LIGHT = 'light';
    case DARK = 'dark';
    case OS = 'os';
}
