<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

enum LinkAnalysisEmailReport: string
{
    case NEVER = 'never';
    case BROKEN = 'broken';
    case ALWAYS = 'always';
}
