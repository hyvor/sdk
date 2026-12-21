<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Http;

use Hyvor\Sdk\Auth\TokenProviderInterface;
use Hyvor\Sdk\Exceptions\AuthenticationException;
use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\Exceptions\NetworkException;
use Hyvor\Sdk\RequestOptions;
use Psr\Http\Client\ClientExceptionInterface;
use Psr\Http\Client\ClientInterface;
use Psr\Http\Message\RequestFactoryInterface;
use Psr\Http\Message\RequestInterface;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\StreamFactoryInterface;
use Psr\Log\LoggerInterface;
use Symfony\Component\Serializer\Serializer;

/**
 * Sends API requests, retrying on 429, 5xx and network errors.
 *
 * @internal
 */
final class Transport
{
    private const BASE_RETRY_DELAY_MS = 200;

    public function __construct(
        private readonly ClientInterface $httpClient,
        private readonly RequestFactoryInterface $requestFactory,
        private readonly StreamFactoryInterface $streamFactory,
        private readonly LoggerInterface $logger,
        private readonly ?TokenProviderInterface $tokenProvider,
        private readonly string $baseUrl,
        private readonly int $defaultRetryMaxAttempts,
        private readonly float $defaultRetryBackoffFactor,
        private readonly string $userAgent,
        private readonly Serializer $serializer,
    ) {
    }

    /**
     * @template T of object
     * @param array<mixed> $data
     * @param class-string<T> $class
     * @return T
     */
    public function denormalize(array $data, string $class): object
    {
        return $this->serializer->denormalize($data, $class, 'json');
    }

    /**
     * @template T of object
     * @param array<mixed> $data
     * @param class-string<T> $class
     * @return T[]
     */
    public function denormalizeList(array $data, string $class): array
    {
        /** @var T[] $list */
        $list = $this->serializer->denormalize($data, $class . '[]', 'json');

        return $list;
    }

    /**
     * @param array<mixed>|null $jsonBody
     * @param array<string, string> $extraHeaders
     * @return array<mixed>
     *
     * @throws HyvorApiException
     */
    public function request(
        string $method,
        string $path,
        ?array $jsonBody = null,
        ?RequestOptions $options = null,
        ?string $apiKeyOverride = null,
        array $extraHeaders = [],
        bool $idempotent = false,
    ): array {
        $extraHeaders = self::withIdempotencyKey($extraHeaders, $options, $idempotent);

        return $this->execute(
            $options,
            fn () => $this->buildJsonRequest($method, $path, $jsonBody, $apiKeyOverride, $options, $extraHeaders),
        );
    }

    /**
     * @param array<string, scalar|null> $fields
     * @param array<string, UploadedFile|null> $files
     * @param array<string, string> $extraHeaders
     * @return array<mixed>
     *
     * @throws HyvorApiException
     */
    public function requestMultipart(
        string $method,
        string $path,
        array $fields,
        array $files,
        ?RequestOptions $options = null,
        ?string $apiKeyOverride = null,
        array $extraHeaders = [],
        bool $idempotent = false,
    ): array {
        $extraHeaders = self::withIdempotencyKey($extraHeaders, $options, $idempotent);

        return $this->execute(
            $options,
            fn () => $this->buildMultipartRequest($method, $path, $fields, $files, $apiKeyOverride, $options, $extraHeaders),
        );
    }

    /**
     * @param array<string, string> $headers
     * @return array<string, string>
     */
    private static function withIdempotencyKey(array $headers, ?RequestOptions $options, bool $idempotent): array
    {
        $key = $options?->idempotencyKey;

        if (!$idempotent) {
            if ($key !== null) {
                throw new \InvalidArgumentException('This endpoint does not support idempotency. Remove the idempotencyKey request option.');
            }

            return $headers;
        }

        $headers['X-Idempotency-Key'] = $key ?? bin2hex(random_bytes(16));

        return $headers;
    }

    /**
     * @param callable(): RequestInterface $buildRequest
     * @return array<mixed>
     *
     * @throws HyvorApiException
     */
    private function execute(?RequestOptions $options, callable $buildRequest): array
    {
        $maxAttempts = max(1, $options->retryMaxAttempts ?? $this->defaultRetryMaxAttempts);
        $backoffFactor = $options->retryBackoffFactor ?? $this->defaultRetryBackoffFactor;

        for ($attempt = 1;; $attempt++) {
            $request = $buildRequest();

            try {
                $response = $this->send($request);
            } catch (ClientExceptionInterface $e) {
                if ($attempt < $maxAttempts) {
                    $this->waitBeforeRetry($attempt, $backoffFactor, null, $e->getMessage());
                    continue;
                }

                throw new NetworkException($e->getMessage(), $e);
            }

            if ($response->getStatusCode() >= 200 && $response->getStatusCode() < 300) {
                return self::decodeSuccessBody($response);
            }

            $exception = ErrorMapper::fromResponse($response, $request);

            if (ErrorMapper::isRetryable($response->getStatusCode()) && $attempt < $maxAttempts) {
                $this->waitBeforeRetry($attempt, $backoffFactor, $response, $exception->getMessage());
                continue;
            }

            throw $exception;
        }
    }

    /**
     * @param array<mixed>|null $jsonBody
     * @param array<string, string> $extraHeaders
     */
    private function buildJsonRequest(
        string $method,
        string $path,
        ?array $jsonBody,
        ?string $apiKeyOverride,
        ?RequestOptions $options,
        array $extraHeaders,
    ): RequestInterface {
        $request = $this->baseRequest($method, $path, $apiKeyOverride, $options, $extraHeaders);

        if ($jsonBody !== null) {
            $request = $request
                ->withHeader('Content-Type', 'application/json')
                ->withBody($this->streamFactory->createStream(json_encode($jsonBody, JSON_THROW_ON_ERROR)));
        }

        return $request;
    }

    /**
     * @param array<string, scalar|null> $fields
     * @param array<string, UploadedFile|null> $files
     * @param array<string, string> $extraHeaders
     */
    private function buildMultipartRequest(
        string $method,
        string $path,
        array $fields,
        array $files,
        ?string $apiKeyOverride,
        ?RequestOptions $options,
        array $extraHeaders,
    ): RequestInterface {
        [$boundary, $body] = MultipartBody::build($fields, $files);

        return $this->baseRequest($method, $path, $apiKeyOverride, $options, $extraHeaders)
            ->withHeader('Content-Type', "multipart/form-data; boundary={$boundary}")
            ->withBody($this->streamFactory->createStream($body));
    }

    /**
     * @param array<string, string> $extraHeaders
     */
    private function baseRequest(
        string $method,
        string $path,
        ?string $apiKeyOverride,
        ?RequestOptions $options,
        array $extraHeaders,
    ): RequestInterface {
        $request = $this->requestFactory
            ->createRequest($method, $this->baseUrl . $path)
            ->withHeader('Authorization', 'Bearer ' . $this->resolveToken($apiKeyOverride))
            ->withHeader('Accept', 'application/json')
            ->withHeader('User-Agent', $this->userAgent);

        foreach ([...$extraHeaders, ...($options->headers ?? [])] as $name => $value) {
            $request = $request->withHeader($name, $value);
        }

        return $request;
    }

    private function send(RequestInterface $request): ResponseInterface
    {
        $this->logger->debug('Hyvor SDK: sending request', ['method' => $request->getMethod(), 'url' => (string) $request->getUri()]);

        $response = $this->httpClient->sendRequest($request);

        $this->logger->debug('Hyvor SDK: received response', [
            'method' => $request->getMethod(),
            'url' => (string) $request->getUri(),
            'status' => $response->getStatusCode(),
        ]);

        return $response;
    }

    /**
     * @throws AuthenticationException
     */
    private function resolveToken(?string $apiKeyOverride): string
    {
        if ($apiKeyOverride !== null) {
            return $apiKeyOverride;
        }

        if ($this->tokenProvider !== null) {
            return $this->tokenProvider->getToken();
        }

        throw new AuthenticationException(
            'No credentials configured. Provide a cloudApiKey/tokenProvider to the client, '
            . 'or pass a resource-level API key when accessing the resource (e.g. $talk->website($id, $apiKey)).',
        );
    }

    /**
     * @return array<mixed>
     */
    private static function decodeSuccessBody(ResponseInterface $response): array
    {
        $body = (string) $response->getBody();

        if ($body === '') {
            return [];
        }

        /** @var array<mixed> $decoded */
        $decoded = json_decode($body, true, 512, JSON_THROW_ON_ERROR);

        return $decoded;
    }

    private function waitBeforeRetry(int $attempt, float $backoffFactor, ?ResponseInterface $response, string $reason): void
    {
        $delayMs = $this->computeBackoffDelayMs($attempt, $backoffFactor, $response);

        $this->logger->warning('Hyvor SDK: retrying request', [
            'attempt' => $attempt,
            'delayMs' => $delayMs,
            'reason' => $reason,
        ]);

        usleep($delayMs * 1000);
    }

    private function computeBackoffDelayMs(int $attempt, float $backoffFactor, ?ResponseInterface $response): int
    {
        $retryAfter = $response !== null ? ErrorMapper::retryAfterSeconds($response) : null;
        if ($retryAfter !== null) {
            return (int) round($retryAfter * 1000);
        }

        return (int) (self::BASE_RETRY_DELAY_MS * ($backoffFactor ** ($attempt - 1)));
    }
}
