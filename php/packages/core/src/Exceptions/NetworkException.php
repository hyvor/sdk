<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Exceptions;

/**
 * Thrown when a request couldn't be sent (connection failure, timeout, ...).
 */
final class NetworkException extends HyvorApiException
{
    public function __construct(string $message, ?\Throwable $previous = null)
    {
        parent::__construct($message, null, null, $previous);
    }
}
