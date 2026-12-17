<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Relay\Dto;

enum SendAttemptRecipientStatus: string
{
    case ACCEPTED = 'accepted';
    case DEFERRED = 'deferred';
    case BOUNCED = 'bounced';
    case FAILED = 'failed';
}
