<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Relay\Dto;

enum BounceReason: string
{
    case RECIPIENT = 'recipient';
    case INFRASTRUCTURE = 'infrastructure';
    case UNKNOWN = 'unknown';
}
