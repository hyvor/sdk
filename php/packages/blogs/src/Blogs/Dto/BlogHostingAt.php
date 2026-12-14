<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

enum BlogHostingAt: string
{
    case SUBDOMAIN = 'subdomain';
    case DOMAIN = 'domain';
    case SELF = 'self';
}
