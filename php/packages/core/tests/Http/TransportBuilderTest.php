<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Tests\Http;

use Hyvor\Sdk\Auth\StaticTokenProvider;
use Hyvor\Sdk\Http\TransportBuilder;
use Hyvor\Sdk\Testing\FakeHttpClient;
use Nyholm\Psr7\Factory\Psr17Factory;
use Nyholm\Psr7\Response;
use PHPUnit\Framework\TestCase;

final class TransportBuilderTest extends TestCase
{
    public function testRejectsBothACloudApiKeyAndATokenProvider(): void
    {
        $this->expectException(\InvalidArgumentException::class);
        TransportBuilder::build('talk', cloudApiKey: 'key', tokenProvider: new StaticTokenProvider('jwt'));
    }

    public function testResolvesTheProductUrlFromTheCloudInstance(): void
    {
        self::assertSame('https://relay.hyvor.example:8443/items', $this->requestUrl(cloudInstance: 'https://hyvor.example:8443'));
    }

    public function testAProductUrlOverridesTheCloudInstance(): void
    {
        self::assertSame('https://relay.example.com/items', $this->requestUrl(productUrl: 'https://relay.example.com'));
    }

    public function testACloudApiKeyIsExchangedForAToken(): void
    {
        $http = new FakeHttpClient();
        $http->queueResponse(new Response(200, [], '{"token":"exchanged-jwt","expires_in":3600}'));
        $http->queueResponse(new Response(200, [], '{}'));
        $factory = new Psr17Factory();

        TransportBuilder::build('relay', cloudApiKey: 'cloud-key', httpClient: $http, requestFactory: $factory, streamFactory: $factory)
            ->request('GET', '/items');

        self::assertSame('https://hyvor.com/api/cloud/token', (string) $http->requests[0]->getUri());
        self::assertSame('Bearer exchanged-jwt', $http->requests[1]->getHeaderLine('Authorization'));
    }

    private function requestUrl(string $cloudInstance = 'https://hyvor.com', ?string $productUrl = null): string
    {
        $http = new FakeHttpClient();
        $http->queueResponse(new Response(200, [], '{}'));
        $factory = new Psr17Factory();

        TransportBuilder::build(
            'relay',
            tokenProvider: new StaticTokenProvider('jwt'),
            productUrl: $productUrl,
            httpClient: $http,
            requestFactory: $factory,
            streamFactory: $factory,
            cloudInstance: $cloudInstance,
        )->request('GET', '/items');

        return (string) $http->requests[0]->getUri();
    }
}
