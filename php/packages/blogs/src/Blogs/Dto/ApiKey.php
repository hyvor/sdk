<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

final class ApiKey
{
    public function __construct(
        public readonly int $id,
        public readonly string $name,
        public readonly ApiKeyType $type,
        public readonly string $api_key,
    ) {
    }
}
