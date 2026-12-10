<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Tests\Auth;

use Hyvor\Sdk\Auth\StaticTokenProvider;
use Hyvor\Sdk\Auth\TokenProviderInterface;
use PHPUnit\Framework\TestCase;

final class StaticTokenProviderTest extends TestCase
{
    public function testReturnsTheGivenTokenEveryTime(): void
    {
        $provider = $this->provider('static-jwt');

        self::assertSame(['static-jwt', 'static-jwt'], [$provider->getToken(), $provider->getToken()]);
    }

    private function provider(string $token): TokenProviderInterface
    {
        return new StaticTokenProvider($token);
    }
}
