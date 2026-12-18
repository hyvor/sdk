<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

final class Webhook
{
    public function __construct(
        public readonly int $id,
        public readonly string $url,
        /** @var WebhookEvent[] */
        public readonly array $events,
        public readonly string $secret,
    ) {
    }
}
