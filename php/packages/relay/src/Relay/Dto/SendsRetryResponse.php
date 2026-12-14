<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Relay\Dto;

final class SendsRetryResponse
{
    public function __construct(
        public readonly int $retried_recipients,
        public readonly Send $send,
    ) {
    }
}
