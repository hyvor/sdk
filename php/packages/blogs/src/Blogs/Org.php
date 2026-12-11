<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs;

use Hyvor\Sdk\Blogs\Org\BlogsResource;
use Hyvor\Sdk\Http\Transport;

/**
 * Org-level access to resources, accessible via `$client->org`.
 *
 * Requires org-level auth (a cloud API key or token provider), since it
 * is not scoped to a single resource.
 */
final class Org
{
    public readonly BlogsResource $blogs;

    public function __construct(Transport $transport)
    {
        $this->blogs = new BlogsResource($transport);
    }
}
