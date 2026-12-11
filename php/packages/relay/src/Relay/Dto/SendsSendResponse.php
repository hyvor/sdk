<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Relay\Dto;

final class SendsSendResponse
{
    public function __construct(
        public readonly int $id,
        public readonly string $message_id,
    ) {
    }
}
