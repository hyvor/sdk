<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

enum UserRole: string
{
    case ADMIN = 'admin';
    case EDITOR = 'editor';
    case WRITER = 'writer';
    case CONTRIBUTOR = 'contributor';
}
