<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

enum PostContentFormat: string
{
    case MARKDOWN = 'markdown';
    case HTML = 'html';
    case JSON = 'json';
}
