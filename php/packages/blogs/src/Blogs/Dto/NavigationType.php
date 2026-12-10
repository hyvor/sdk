<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

enum NavigationType: string
{
    case HEADER = 'header';
    case FOOTER = 'footer';
}
