<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Tests\Http\Fixtures;

final class Stats
{
    public function __construct(
        public readonly int $sends,
        public readonly float $rate,
    ) {
    }
}
