<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Tests\Post;

use Hyvor\Sdk\Post\Dto\Issue;
use Hyvor\Sdk\Post\Dto\IssueStatus;
use Hyvor\Sdk\Post\Dto\Newsletter;
use Hyvor\Sdk\Testing\DtoFixtures;
use Hyvor\Sdk\Testing\FakeHttpClient;
use Hyvor\Sdk\Tests\Support\PostTestCase;

final class NewsletterTest extends PostTestCase
{
    public function testTheNewsletterIdIsSentInTheXNewsletterIdHeader(): void
    {
        $http = new FakeHttpClient();
        $this->queueJson($http, []);

        $this->client($http)->newsletter(self::NEWSLETTER_ID)->issues->delete(1);

        $request = $http->requests[0];
        self::assertSame($this->baseUrl() . '/issues/1', (string) $request->getUri());
        self::assertSame((string) self::NEWSLETTER_ID, $request->getHeaderLine('X-Newsletter-Id'));
    }

    public function testNewsletterHeadersAreSentWithEveryRequest(): void
    {
        $http = new FakeHttpClient();
        $this->queueJson($http, []);

        $this->client($http)->newsletter(self::NEWSLETTER_ID, headers: ['X-Custom' => 'value'])->issues->delete(1);

        $request = $http->requests[0];
        self::assertSame('value', $request->getHeaderLine('X-Custom'));
        self::assertSame((string) self::NEWSLETTER_ID, $request->getHeaderLine('X-Newsletter-Id'));
    }

    public function testOrgEndpointsAreNotScopedToANewsletter(): void
    {
        $http = new FakeHttpClient();
        $this->queueJson($http, DtoFixtures::make(Newsletter::class), 201);

        $this->client($http)->org->newsletters->create(['name' => 'My Newsletter', 'subdomain' => 'my-newsletter']);

        $request = $http->requests[0];
        self::assertSame($this->baseUrl() . '/newsletters', (string) $request->getUri());
        self::assertFalse($request->hasHeader('X-Newsletter-Id'));
    }

    public function testAResourceApiKeyOverridesTheClientAuth(): void
    {
        $http = new FakeHttpClient();
        $this->queueJson($http, []);

        $this->client($http)->newsletter(self::NEWSLETTER_ID, 'newsletter-api-key')->issues->delete(1);

        self::assertSame('Bearer newsletter-api-key', $http->requests[0]->getHeaderLine('Authorization'));
    }

    public function testDecodesANestedResponse(): void
    {
        $http = new FakeHttpClient();
        $this->queueJson($http, DtoFixtures::make(Issue::class, ['subject' => 'Hello', 'status' => 'sent', 'lists' => [1, 2]]));

        $issue = $this->client($http)->newsletter(self::NEWSLETTER_ID)->issues->get(1);

        self::assertSame('Hello', $issue->subject);
        self::assertSame(IssueStatus::SENT, $issue->status);
        self::assertSame([1, 2], $issue->lists);
    }
}
