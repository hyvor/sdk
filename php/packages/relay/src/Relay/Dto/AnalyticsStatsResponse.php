<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Relay\Dto;

final class AnalyticsStatsResponse
{
    public function __construct(
        public readonly int $sends,
        public readonly float $bounce_rate,
        public readonly float $complaint_rate,
    ) {
    }
}
