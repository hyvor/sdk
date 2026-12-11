<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

enum BlogType: string
{
    case DEFAULT = 'default';
    case DEV = 'dev';
    case PREVIEW = 'preview';
}
