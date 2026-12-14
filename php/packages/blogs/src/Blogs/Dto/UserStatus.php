<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

enum UserStatus: string
{
    case INVITED = 'invited';
    case ACTIVE = 'active';
    case BLOCKED = 'blocked';
}
