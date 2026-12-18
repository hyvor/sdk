<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Auth;

/**
 * Returns the bearer token for requests.
 */
interface TokenProviderInterface
{
    public function getToken(): string;
}
