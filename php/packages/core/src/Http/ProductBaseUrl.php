<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Http;

/**
 * @internal
 */
final class ProductBaseUrl
{
    public static function resolve(string $cloudInstance, string $product): string
    {
        $parts = parse_url($cloudInstance);
        $scheme = $parts['scheme'] ?? 'https';
        $host = $parts['host'] ?? $cloudInstance;
        $port = isset($parts['port']) ? ':' . $parts['port'] : '';

        return "{$scheme}://{$product}.{$host}{$port}";
    }
}
