<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

enum ApiKeyType: string
{
    case CONSOLE = 'console';
    case DELIVERY = 'delivery';
}
