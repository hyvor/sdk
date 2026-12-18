<?php

declare(strict_types=1);

namespace Hyvor\Sdk;

/**
 * Per-request overrides. Null fields use the client's setting, and `headers`
 * override the resource client's headers.
 */
final class RequestOptions
{
    /**
     * @param array<string, string> $headers
     */
    public function __construct(
        public readonly ?int $retryMaxAttempts = null,
        public readonly ?float $retryBackoffFactor = null,
        public readonly array $headers = [],
        public readonly ?string $idempotencyKey = null,
    ) {
    }
}
