<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Exceptions;

/**
 * Thrown for HTTP 401/403, or when no credentials are configured.
 */
final class AuthenticationException extends HyvorApiException
{
}
