<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Tests\Talk;

use Hyvor\Sdk\Talk\Dto\Mod;
use Hyvor\Sdk\Talk\Dto\UserMini;
use Hyvor\Sdk\Talk\Dto\Website;
use Hyvor\Sdk\Talk\Dto\WebsitesCreateResponse;
use Hyvor\Sdk\Testing\DtoFixtures;
use Hyvor\Sdk\Testing\FakeHttpClient;
use Hyvor\Sdk\Tests\Support\TalkTestCase;

final class WebsiteTest extends TalkTestCase
{
    public function testTheWebsiteIdIsSentInThePath(): void
    {
        $http = new FakeHttpClient();
        $this->queueJson($http, []);

        $this->client($http)->website(self::WEBSITE_ID)->domains->update(['domains' => ['blog.example.com']]);

        self::assertSame($this->baseUrl() . '/domains', (string) $http->requests[0]->getUri());
    }

    public function testWebsiteHeadersAreSentWithEveryRequest(): void
    {
        $http = new FakeHttpClient();
        $this->queueJson($http, []);

        $this->client($http)->website(self::WEBSITE_ID, headers: ['X-Auth-User-Email' => 'mod@example.com'])->delete();

        self::assertSame('mod@example.com', $http->requests[0]->getHeaderLine('X-Auth-User-Email'));
    }

    public function testOrgEndpointsAreNotScopedToAWebsite(): void
    {
        $http = new FakeHttpClient();
        $this->queueJson($http, DtoFixtures::make(WebsitesCreateResponse::class), 201);

        $this->client($http)->org->websites->create(['name' => 'My Blog', 'domain' => 'blog.example.com']);

        self::assertSame('https://talk.hyvor.com/api/console/v1/websites', (string) $http->requests[0]->getUri());
    }

    public function testAResourceApiKeyOverridesTheClientAuth(): void
    {
        $http = new FakeHttpClient();
        $this->queueJson($http, []);

        $this->client($http)->website(self::WEBSITE_ID, 'website-api-key')->delete();

        self::assertSame('Bearer website-api-key', $http->requests[0]->getHeaderLine('Authorization'));
    }

    public function testDecodesANestedResponse(): void
    {
        $http = new FakeHttpClient();
        $this->queueJson($http, DtoFixtures::make(WebsitesCreateResponse::class, [
            'website' => DtoFixtures::make(Website::class, ['name' => 'My Blog']),
            'mod' => DtoFixtures::make(Mod::class, ['user' => DtoFixtures::make(UserMini::class, ['username' => 'owner'])]),
        ]), 201);

        $created = $this->client($http)->org->websites->create(['name' => 'My Blog', 'domain' => 'blog.example.com']);

        self::assertSame('My Blog', $created->website->name);
        self::assertNotNull($created->mod);
        self::assertSame('owner', $created->mod->user->username);
    }
}
