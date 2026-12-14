<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

enum WebhookDeliveryStatus: string
{
    case PENDING = 'pending';
    case RETRYING = 'retrying';
    case FAILED = 'failed';
    case SUCCESS = 'success';
}
