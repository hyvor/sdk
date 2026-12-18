<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Tests\Relay;

use Closure;
use Hyvor\Sdk\Relay\Dto\AnalyticsStatsResponse;
use Hyvor\Sdk\Relay\Dto\ApiKey;
use Hyvor\Sdk\Relay\Dto\Domain;
use Hyvor\Sdk\Relay\Dto\Project;
use Hyvor\Sdk\Relay\Dto\ProjectUser;
use Hyvor\Sdk\Relay\Dto\Send;
use Hyvor\Sdk\Relay\Dto\SendContent;
use Hyvor\Sdk\Relay\Dto\SendsRetryResponse;
use Hyvor\Sdk\Relay\Dto\SendsSendResponse;
use Hyvor\Sdk\Relay\Dto\Suppression;
use Hyvor\Sdk\Relay\Dto\Webhook;
use Hyvor\Sdk\Relay\Dto\WebhookDelivery;
use Hyvor\Sdk\Relay\RelayClient;
use Hyvor\Sdk\Testing\DtoFixtures;
use Hyvor\Sdk\Testing\FakeHttpClient;
use Hyvor\Sdk\Tests\Support\RelayTestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class EndpointsTest extends RelayTestCase
{
    private const ID = 5;

    /**
     * @param Closure(RelayClient): mixed $call
     * @param 'none'|'json'|'multipart' $body
     * @param class-string|list{class-string}|'raw'|null $response
     */
    #[DataProvider('endpoints')]
    public function testEndpoint(Closure $call, string $method, string $path, string $body, string|array|null $response, bool $org = false): void
    {
        $http = new FakeHttpClient();
        $this->queueJson($http, match (true) {
            $response === null, $response === 'raw' => [],
            is_array($response) => [DtoFixtures::make($response[0])],
            default => DtoFixtures::make($response),
        });

        $result = $call($this->client($http));

        if ($response === null) {
            self::assertNull($result);
        } elseif ($response === 'raw') {
            self::assertSame([], $result);
        } elseif (is_array($response)) {
            self::assertIsArray($result);
            self::assertCount(1, $result);
            self::assertInstanceOf($response[0], $result[0]);
        } else {
            self::assertInstanceOf($response, $result);
        }

        $request = $http->requests[0];
        self::assertSame($method, $request->getMethod());
        self::assertSame('https://relay.hyvor.com' . ($org ? '' : '') . $path, (string) $request->getUri());
        self::assertSame($org ? '' : (string) self::ID, $request->getHeaderLine('X-Project-Id'));

        $contentType = $request->getHeaderLine('Content-Type');
        match ($body) {
            'json' => self::assertSame('application/json', $contentType),
            'multipart' => self::assertStringStartsWith('multipart/form-data; boundary=', $contentType),
            'none' => self::assertSame('', (string) $request->getBody()),
        };
    }

    /**
     * @return array<string, array{0: Closure(RelayClient): mixed, 1: string, 2: string, 3: 'none'|'json'|'multipart', 4: class-string|list{class-string}|'raw'|null, 5?: bool}>
     */
    public static function endpoints(): array
    {
        return [
            'analytics.stats' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->analytics->stats(), 'GET', '/api/console/analytics/stats', 'none', AnalyticsStatsResponse::class],
            'analytics.sendsChart' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->analytics->sendsChart(), 'GET', '/api/console/analytics/sends/chart', 'none', 'raw'],
            'api_keys.list' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->api_keys->list(), 'GET', '/api/console/api-keys', 'none', [ApiKey::class]],
            'api_keys.create' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->api_keys->create(['name' => 'x', 'scopes' => []]), 'POST', '/api/console/api-keys', 'json', ApiKey::class],
            'api_keys.delete' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->api_keys->delete(5), 'DELETE', '/api/console/api-keys/5', 'none', null],
            'api_keys.update' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->api_keys->update(5, ['name' => 'x', 'is_enabled' => true, 'scopes' => [], 'allowed_ips' => []]), 'PATCH', '/api/console/api-keys/5', 'json', ApiKey::class],
            'domains.list' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->domains->list(), 'GET', '/api/console/domains', 'none', [Domain::class]],
            'domains.create' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->domains->create(['domain' => 'x']), 'POST', '/api/console/domains', 'json', Domain::class],
            'domains.delete' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->domains->delete([]), 'DELETE', '/api/console/domains', 'json', null],
            'domains.verify' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->domains->verify([]), 'POST', '/api/console/domains/verify', 'json', Domain::class],
            'domains.get' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->domains->get([]), 'GET', '/api/console/domains/by', 'json', Domain::class],
            'get' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->get(), 'GET', '/api/console/project', 'none', Project::class],
            'update' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->update(['name' => 'x']), 'PATCH', '/api/console/project', 'json', Project::class],
            'project_users.list' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->project_users->list(), 'GET', '/api/console/project-users', 'none', [ProjectUser::class]],
            'project_users.create' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->project_users->create(['user_id' => 1, 'scopes' => []]), 'POST', '/api/console/project-users', 'json', ProjectUser::class],
            'project_users.deleteAll' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->project_users->deleteAll(), 'DELETE', '/api/console/project-users', 'none', null],
            'project_users.delete' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->project_users->delete(5), 'DELETE', '/api/console/project-users/5', 'none', null],
            'sends.list' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->sends->list(), 'GET', '/api/console/sends', 'none', [Send::class]],
            'sends.send' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->sends->send(['from' => [], 'to' => []]), 'POST', '/api/console/sends', 'json', SendsSendResponse::class],
            'sends.get' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->sends->get(5), 'GET', '/api/console/sends/5', 'none', Send::class],
            'sends.retry' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->sends->retry(5, []), 'POST', '/api/console/sends/5/retry', 'json', SendsRetryResponse::class],
            'sends.getByUuid' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->sends->getByUuid('a b'), 'GET', '/api/console/sends/uuid/a%20b', 'none', Send::class],
            'sends.getContent' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->sends->getContent('a b'), 'GET', '/api/console/sends/uuid/a%20b/content', 'none', SendContent::class],
            'suppressions.list' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->suppressions->list(), 'GET', '/api/console/suppressions', 'none', [Suppression::class]],
            'suppressions.delete' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->suppressions->delete(5), 'DELETE', '/api/console/suppressions/5', 'none', null],
            'webhooks.list' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->webhooks->list(), 'GET', '/api/console/webhooks', 'none', [Webhook::class]],
            'webhooks.create' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->webhooks->create(['url' => 'x', 'description' => 'x', 'events' => []]), 'POST', '/api/console/webhooks', 'json', Webhook::class],
            'webhooks.delete' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->webhooks->delete(5), 'DELETE', '/api/console/webhooks/5', 'none', null],
            'webhooks.update' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->webhooks->update(5, ['url' => 'x', 'description' => 'x', 'events' => []]), 'PATCH', '/api/console/webhooks/5', 'json', Webhook::class],
            'webhooks.listDeliveries' => [fn (RelayClient $c) => $c->project(headers: ['X-Project-Id' => (string) self::ID])->webhooks->listDeliveries(), 'GET', '/api/console/webhooks/deliveries', 'none', [WebhookDelivery::class]],
            'org.projects.create' => [fn (RelayClient $c) => $c->org->projects->create(['name' => 'x', 'send_type' => 'transactional']), 'POST', '/api/console/projects', 'json', ProjectUser::class, true],
        ];
    }
}
