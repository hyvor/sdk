<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Auth;

/**
 * Always returns the same token.
 */
final class StaticTokenProvider implements TokenProviderInterface
{
    public function __construct(private readonly string $token)
    {
    }

    public function getToken(): string
    {
        return $this->token;
    }
}
