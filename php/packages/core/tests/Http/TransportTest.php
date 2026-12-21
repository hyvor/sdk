<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Tests\Http;

use Hyvor\Sdk\Auth\StaticTokenProvider;
use Hyvor\Sdk\Exceptions\ApiException;
use Hyvor\Sdk\Exceptions\AuthenticationException;
use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\Exceptions\NetworkException;
use Hyvor\Sdk\Exceptions\NotFoundException;
use Hyvor\Sdk\Exceptions\RateLimitException;
use Hyvor\Sdk\Exceptions\ServerErrorException;
use Hyvor\Sdk\Exceptions\ValidationFailedException;
use Hyvor\Sdk\Http\Transport;
use Hyvor\Sdk\Http\TransportBuilder;
use Hyvor\Sdk\Http\UploadedFile;
use Hyvor\Sdk\RequestOptions;
use Hyvor\Sdk\Testing\FakeHttpClient;
use Hyvor\Sdk\Testing\FakeHttpTransportException;
use Hyvor\Sdk\Tests\Http\Fixtures\Stats;
use Hyvor\Sdk\Version;
use Nyholm\Psr7\Factory\Psr17Factory;
use Nyholm\Psr7\Response;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class TransportTest extends TestCase
{
    public function testSendsAnAuthenticatedRequestAndDecodesTheBody(): void
    {
        $http = new FakeHttpClient();
        $http->queueResponse(new Response(200, [], '{"id":1}'));

        $result = $this->transport($http)->request('GET', '/api/console/website');

        self::assertSame(['id' => 1], $result);

        $request = $http->requests[0];
        self::assertSame('GET', $request->getMethod());
        self::assertSame('https://talk.hyvor.com/api/console/website', (string) $request->getUri());
        self::assertSame('Bearer test-jwt', $request->getHeaderLine('Authorization'));
        self::assertSame('application/json', $request->getHeaderLine('Accept'));
        self::assertSame('hyvor/sdk-php-talk/' . Version::VERSION, $request->getHeaderLine('User-Agent'));
        self::assertSame('', (string) $request->getBody());
    }

    public function testSendsAJsonBody(): void
    {
        $http = new FakeHttpClient();
        $http->queueResponse(new Response(200, [], '{}'));

        $this->transport($http)->request('POST', '/items', ['name' => 'x', 'tags' => ['a']]);

        $request = $http->requests[0];
        self::assertSame('application/json', $request->getHeaderLine('Content-Type'));
        self::assertSame('{"name":"x","tags":["a"]}', (string) $request->getBody());
    }

    public function testAnEmptySuccessBodyDecodesToAnEmptyArray(): void
    {
        $http = new FakeHttpClient();
        $http->queueResponse(new Response(204));

        self::assertSame([], $this->transport($http)->request('DELETE', '/items/1'));
    }

    public function testSendsAMultipartBody(): void
    {
        $http = new FakeHttpClient();
        $http->queueResponse(new Response(200, [], '{}'));

        $this->transport($http)->requestMultipart(
            'POST',
            '/media',
            ['name' => 'Logo', 'post_id' => null],
            ['file' => new UploadedFile('a.png', 'PNGDATA', 'image/png'), 'thumbnail' => null],
        );

        $request = $http->requests[0];
        self::assertMatchesRegularExpression('/^multipart\/form-data; boundary=(\S+)$/', $request->getHeaderLine('Content-Type'));
        $body = (string) $request->getBody();
        self::assertStringContainsString("Content-Disposition: form-data; name=\"name\"\r\n\r\nLogo\r\n", $body);
        self::assertStringContainsString(
            "Content-Disposition: form-data; name=\"file\"; filename=\"a.png\"\r\nContent-Type: image/png\r\n\r\nPNGDATA\r\n",
            $body,
        );
        self::assertStringNotContainsString('post_id', $body);
        self::assertStringNotContainsString('thumbnail', $body);
    }

    public function testRequestOptionHeadersOverrideClientHeaders(): void
    {
        $http = new FakeHttpClient();
        $http->queueResponse(new Response(200, [], '{}'));

        $this->transport($http)->request(
            'GET',
            '/items',
            options: new RequestOptions(headers: ['X-Auth-User-Email' => 'call@example.com']),
            extraHeaders: ['X-Auth-User-Email' => 'client@example.com', 'X-Project-Id' => '42'],
        );

        $request = $http->requests[0];
        self::assertSame('call@example.com', $request->getHeaderLine('X-Auth-User-Email'));
        self::assertSame('42', $request->getHeaderLine('X-Project-Id'));
    }

    public function testAnApiKeyOverridesTheTokenProvider(): void
    {
        $http = new FakeHttpClient();
        $http->queueResponse(new Response(200, [], '{}'));

        $this->transport($http)->request('GET', '/items', apiKeyOverride: 'resource-key');

        self::assertSame('Bearer resource-key', $http->requests[0]->getHeaderLine('Authorization'));
    }

    public function testThrowsWithoutCredentials(): void
    {
        $http = new FakeHttpClient();
        $factory = new Psr17Factory();
        $transport = TransportBuilder::build('talk', httpClient: $http, requestFactory: $factory, streamFactory: $factory);

        $this->expectException(AuthenticationException::class);
        $transport->request('GET', '/items');
    }

    /**
     * @param class-string<HyvorApiException> $exception
     */
    #[DataProvider('errorStatuses')]
    public function testMapsErrorStatuses(int $status, string $exception): void
    {
        $http = new FakeHttpClient();
        $http->queueResponse(new Response($status, [], '{"message":"Nope"}'));

        try {
            $this->transport($http, retryMaxAttempts: 1)->request('GET', '/items');
            self::fail('Expected an exception.');
        } catch (HyvorApiException $e) {
            self::assertInstanceOf($exception, $e);
            self::assertSame('Nope', $e->getMessage());
            self::assertSame($status, $e->statusCode);
            self::assertSame(['message' => 'Nope'], $e->responseBody);
        }
    }

    /**
     * @return array<int, array{int, class-string<HyvorApiException>}>
     */
    public static function errorStatuses(): array
    {
        return [
            '400' => [400, ApiException::class],
            '401' => [401, AuthenticationException::class],
            '403' => [403, AuthenticationException::class],
            '404' => [404, NotFoundException::class],
            '409' => [409, ApiException::class],
            '422' => [422, ValidationFailedException::class],
            '429' => [429, RateLimitException::class],
            '500' => [500, ServerErrorException::class],
            '503' => [503, ServerErrorException::class],
        ];
    }

    public function testFallsBackToAGenericErrorMessage(): void
    {
        $http = new FakeHttpClient();
        $http->queueResponse(new Response(404, [], 'not json'));

        $this->expectExceptionMessage('GET https://talk.hyvor.com/items returned HTTP 404');
        $this->transport($http)->request('GET', '/items');
    }

    public function testValidationErrorsAreExposedAndNotRetried(): void
    {
        $http = new FakeHttpClient();
        $http->queueResponse(new Response(422, [], '{"message":"Invalid","errors":{"domain":["Taken."]}}'));

        try {
            $this->transport($http)->request('POST', '/items', ['domain' => 'x']);
            self::fail('Expected an exception.');
        } catch (ValidationFailedException $e) {
            self::assertSame(['domain' => ['Taken.']], $e->errors);
        }

        self::assertCount(1, $http->requests);
    }

    public function testRetriesRateLimitsAndServerErrors(): void
    {
        $http = new FakeHttpClient();
        $http->queueResponse(new Response(429, [], '{}'));
        $http->queueResponse(new Response(503, [], '{}'));
        $http->queueResponse(new Response(200, [], '{"ok":true}'));

        self::assertSame(['ok' => true], $this->transport($http)->request('GET', '/items'));
        self::assertCount(3, $http->requests);
    }

    public function testGivesUpAfterRetryMaxAttempts(): void
    {
        $http = new FakeHttpClient();
        $http->queueResponse(new Response(500, [], '{}'));
        $http->queueResponse(new Response(500, [], '{}'));

        try {
            $this->transport($http, retryMaxAttempts: 2)->request('GET', '/items');
            self::fail('Expected an exception.');
        } catch (ServerErrorException) {
        }

        self::assertCount(2, $http->requests);
    }

    public function testRequestOptionsOverrideRetryMaxAttempts(): void
    {
        $http = new FakeHttpClient();
        $http->queueResponse(new Response(500, [], '{}'));

        try {
            $this->transport($http, retryMaxAttempts: 3)->request('GET', '/items', options: new RequestOptions(retryMaxAttempts: 1));
            self::fail('Expected an exception.');
        } catch (ServerErrorException) {
        }

        self::assertCount(1, $http->requests);
    }

    public function testSurfacesRetryAfterWhenRateLimitRetriesAreExhausted(): void
    {
        $http = new FakeHttpClient();
        $http->queueResponse(new Response(429, ['Retry-After' => '5'], '{}'));

        try {
            $this->transport($http, retryMaxAttempts: 1)->request('GET', '/items');
            self::fail('Expected an exception.');
        } catch (RateLimitException $e) {
            self::assertSame(5.0, $e->retryAfterSeconds);
        }
    }

    public function testRetriesANetworkError(): void
    {
        $http = new FakeHttpClient();
        $http->queueException(new FakeHttpTransportException('connection refused'));
        $http->queueResponse(new Response(200, [], '{"ok":true}'));

        self::assertSame(['ok' => true], $this->transport($http)->request('GET', '/items'));
    }

    public function testThrowsANetworkExceptionAfterRetriesAreExhausted(): void
    {
        $http = new FakeHttpClient();
        $http->queueException(new FakeHttpTransportException('timeout'));
        $http->queueException(new FakeHttpTransportException('timeout'));

        $this->expectException(NetworkException::class);
        $this->transport($http, retryMaxAttempts: 2)->request('GET', '/items');
    }

    public function testAnIdempotentRequestSendsTheSameGeneratedKeyOnRetries(): void
    {
        $http = new FakeHttpClient();
        $http->queueResponse(new Response(503, [], '{}'));
        $http->queueException(new FakeHttpTransportException('connection refused'));
        $http->queueResponse(new Response(200, [], '{}'));

        $this->transport($http)->request('POST', '/items', idempotent: true);

        $key = $http->requests[0]->getHeaderLine('X-Idempotency-Key');
        self::assertMatchesRegularExpression('/^[0-9a-f]{32}$/', $key);
        self::assertCount(3, $http->requests);
        foreach ($http->requests as $request) {
            self::assertSame($key, $request->getHeaderLine('X-Idempotency-Key'));
        }
    }

    public function testAnIdempotentRequestSendsTheGivenKey(): void
    {
        $http = new FakeHttpClient();
        $http->queueResponse(new Response(200, [], '{}'));

        $this->transport($http)->request('POST', '/items', options: new RequestOptions(idempotencyKey: 'order-1'), idempotent: true);

        self::assertSame('order-1', $http->requests[0]->getHeaderLine('X-Idempotency-Key'));
    }

    public function testRejectsAnIdempotencyKeyForAnEndpointWithoutIdempotency(): void
    {
        $http = new FakeHttpClient();

        try {
            $this->transport($http)->request('POST', '/items', options: new RequestOptions(idempotencyKey: 'order-1'));
            self::fail('Expected an exception.');
        } catch (\InvalidArgumentException) {
        }

        self::assertCount(0, $http->requests);
    }

    public function testDenormalizesAWholeNumberIntoAFloatField(): void
    {
        $transport = $this->transport(new FakeHttpClient());

        $stats = $transport->denormalize(['sends' => 3, 'rate' => 0], Stats::class);
        self::assertSame(0.0, $stats->rate);

        $list = $transport->denormalizeList([['sends' => 1, 'rate' => 1]], Stats::class);
        self::assertSame(1.0, $list[0]->rate);
    }

    private function transport(FakeHttpClient $http, int $retryMaxAttempts = 3): Transport
    {
        $factory = new Psr17Factory();

        return TransportBuilder::build(
            'talk',
            tokenProvider: new StaticTokenProvider('test-jwt'),
            httpClient: $http,
            requestFactory: $factory,
            streamFactory: $factory,
            retryMaxAttempts: $retryMaxAttempts,
            retryBackoffFactor: 1.0,
        );
    }
}
