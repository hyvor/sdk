<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Tests\Relay;

use Hyvor\Sdk\Relay\Dto\ProjectUser;
use Hyvor\Sdk\Relay\Dto\Send;
use Hyvor\Sdk\Relay\Dto\SendRecipient;
use Hyvor\Sdk\Relay\Dto\SendRecipientStatus;
use Hyvor\Sdk\Testing\DtoFixtures;
use Hyvor\Sdk\Testing\FakeHttpClient;
use Hyvor\Sdk\Tests\Support\RelayTestCase;

final class ProjectTest extends RelayTestCase
{
    public function testProjectHeadersAreSentWithEveryRequest(): void
    {
        $http = new FakeHttpClient();
        $this->queueJson($http, []);

        $this->client($http)->project(headers: ['X-Custom' => 'value'])->webhooks->delete(1);

        self::assertSame('value', $http->requests[0]->getHeaderLine('X-Custom'));
    }

    public function testOrgEndpointsAreNotScopedToAProject(): void
    {
        $http = new FakeHttpClient();
        $this->queueJson($http, DtoFixtures::make(ProjectUser::class), 201);

        $this->client($http)->org->projects->create(['name' => 'My Project', 'send_type' => 'transactional']);

        $request = $http->requests[0];
        self::assertSame($this->baseUrl() . '/projects', (string) $request->getUri());
        self::assertFalse($request->hasHeader('X-Project-Id'));
    }

    public function testAResourceApiKeyOverridesTheClientAuth(): void
    {
        $http = new FakeHttpClient();
        $this->queueJson($http, []);

        $this->client($http)->project('project-api-key')->webhooks->delete(1);

        self::assertSame('Bearer project-api-key', $http->requests[0]->getHeaderLine('Authorization'));
    }

    public function testDecodesANestedResponse(): void
    {
        $http = new FakeHttpClient();
        $this->queueJson($http, DtoFixtures::make(Send::class, [
            'subject' => 'Welcome',
            'recipients' => [DtoFixtures::make(SendRecipient::class, ['address' => 'user@example.com', 'status' => 'bounced'])],
        ]));

        $send = $this->client($http)->project()->sends->get(1);

        self::assertSame('Welcome', $send->subject);
        self::assertCount(1, $send->recipients);
        self::assertInstanceOf(SendRecipient::class, $send->recipients[0]);
        self::assertSame('user@example.com', $send->recipients[0]->address);
        self::assertSame(SendRecipientStatus::BOUNCED, $send->recipients[0]->status);
    }
}
