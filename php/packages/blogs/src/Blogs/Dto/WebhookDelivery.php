<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

final class WebhookDelivery
{
    public function __construct(
        public readonly int $id,
        public readonly int $created_at,
        public readonly string $url,
        public readonly WebhookEvent $event,
        public readonly WebhookDeliveryStatus $status,
        public readonly ?string $response,
    ) {
    }
}
