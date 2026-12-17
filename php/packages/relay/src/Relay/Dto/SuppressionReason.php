<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Relay\Dto;

enum SuppressionReason: string
{
    case BOUNCE = 'bounce';
    case COMPLAINT = 'complaint';
}
