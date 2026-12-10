<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Tests\Blogs;

use Hyvor\Sdk\Blogs\Dto\BlogList;
use Hyvor\Sdk\Blogs\Dto\BlogsCreateResponse;
use Hyvor\Sdk\Blogs\Dto\BlogType;
use Hyvor\Sdk\Testing\DtoFixtures;
use Hyvor\Sdk\Testing\FakeHttpClient;
use Hyvor\Sdk\Tests\Support\BlogsTestCase;

final class BlogTest extends BlogsTestCase
{
    public function testTheSubdomainIsSentEscapedInThePath(): void
    {
        $http = new FakeHttpClient();
        $this->queueJson($http, []);

        $this->client($http)->blog('a/b c')->tags->delete(7);

        self::assertSame('https://blogs.hyvor.com/api/console/v0/blog/a%2Fb%20c/tag/7', (string) $http->requests[0]->getUri());
    }

    public function testBlogHeadersAreSentWithEveryRequest(): void
    {
        $http = new FakeHttpClient();
        $this->queueJson($http, []);

        $this->client($http)->blog(self::SUBDOMAIN, headers: ['X-Custom' => 'value'])->tags->delete(7);

        self::assertSame('value', $http->requests[0]->getHeaderLine('X-Custom'));
    }

    public function testOrgEndpointsAreNotScopedToABlog(): void
    {
        $http = new FakeHttpClient();
        $this->queueJson($http, DtoFixtures::make(BlogsCreateResponse::class), 201);

        $this->client($http)->org->blogs->create(['name' => 'New Blog', 'subdomain' => 'new-blog']);

        self::assertSame('https://blogs.hyvor.com/api/console/v0/blog', (string) $http->requests[0]->getUri());
    }

    public function testAResourceApiKeyOverridesTheClientAuth(): void
    {
        $http = new FakeHttpClient();
        $this->queueJson($http, []);

        $this->client($http)->blog(self::SUBDOMAIN, 'blog-api-key')->tags->delete(7);

        self::assertSame('Bearer blog-api-key', $http->requests[0]->getHeaderLine('Authorization'));
    }

    public function testDecodesANestedResponse(): void
    {
        $http = new FakeHttpClient();
        $this->queueJson($http, DtoFixtures::make(BlogsCreateResponse::class, [
            'blog' => DtoFixtures::make(BlogList::class, ['subdomain' => 'new-blog', 'type' => 'default']),
        ]), 201);

        $created = $this->client($http)->org->blogs->create(['name' => 'New Blog', 'subdomain' => 'new-blog']);

        self::assertSame('new-blog', $created->blog->subdomain);
        self::assertSame(BlogType::DEFAULT, $created->blog->type);
    }
}
