<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Http;

/**
 * A file to upload.
 */
final class UploadedFile
{
    public function __construct(
        public readonly string $filename,
        public readonly string $contents,
        public readonly string $contentType = 'application/octet-stream',
    ) {
    }
}
