<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Org;

use Hyvor\Sdk\Blogs\Dto\BlogsCreateResponse;
use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\Http\Transport;
use Hyvor\Sdk\RequestOptions;

/**
 * `$client->org->blogs`
 */
final class BlogsResource
{
    public function __construct(private readonly Transport $transport)
    {
    }

    /**
     * Create a blog
     *
     * Creates a new blog for the current organization.
     *
     * POST /api/console/v0/blog
     *
     * @param array{
     *     name: string,
     *     subdomain?: string|null,
     *     is_dev?: bool,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function create(array $data, ?RequestOptions $options = null): BlogsCreateResponse
    {
        $result = $this->transport->request('POST', '/api/console/v0/blog', $data, $options);

        return $this->transport->denormalize($result, BlogsCreateResponse::class);
    }
}
