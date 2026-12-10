<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Tests\Support;

use Hyvor\Sdk\Auth\StaticTokenProvider;
use Hyvor\Sdk\Blogs\BlogsClient;
use Hyvor\Sdk\Testing\FakeHttpClient;
use Nyholm\Psr7\Factory\Psr17Factory;
use Nyholm\Psr7\Response;
use PHPUnit\Framework\TestCase;

/**
 * Shared helpers for Blogs tests: a preconfigured client and a JSON response
 * helper, so each test file doesn't have to redefine the auth/http wiring.
 */
abstract class BlogsTestCase extends TestCase
{
    protected const SUBDOMAIN = 'my-blog';

    protected function client(FakeHttpClient $httpClient, int $retryMaxAttempts = 3): BlogsClient
    {
        $factory = new Psr17Factory();

        return new BlogsClient(
            httpClient: $httpClient,
            requestFactory: $factory,
            streamFactory: $factory,
            tokenProvider: new StaticTokenProvider('test-jwt-token'),
            retryMaxAttempts: $retryMaxAttempts,
        );
    }

    /**
     * @param array<mixed> $data
     */
    protected function queueJson(FakeHttpClient $http, array $data, int $status = 200): void
    {
        $http->queueResponse(new Response($status, [], json_encode($data, JSON_THROW_ON_ERROR)));
    }
}
