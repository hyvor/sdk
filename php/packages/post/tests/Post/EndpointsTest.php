<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Tests\Post;

use Closure;
use Hyvor\Sdk\Post\Dto\ApiKey;
use Hyvor\Sdk\Post\Dto\Domain;
use Hyvor\Sdk\Post\Dto\DomainsVerifyResponse;
use Hyvor\Sdk\Post\Dto\ImportsGetLimitsResponse;
use Hyvor\Sdk\Post\Dto\Issue;
use Hyvor\Sdk\Post\Dto\IssuesGetReportResponse;
use Hyvor\Sdk\Post\Dto\IssuesGetTestDataResponse;
use Hyvor\Sdk\Post\Dto\IssuesPreviewResponse;
use Hyvor\Sdk\Post\Dto\IssuesSendTestResponse;
use Hyvor\Sdk\Post\Dto\IssuesStats;
use Hyvor\Sdk\Post\Dto\ListObject;
use Hyvor\Sdk\Post\Dto\Media;
use Hyvor\Sdk\Post\Dto\Newsletter;
use Hyvor\Sdk\Post\Dto\Send;
use Hyvor\Sdk\Post\Dto\SendingProfile;
use Hyvor\Sdk\Post\Dto\Subscriber;
use Hyvor\Sdk\Post\Dto\SubscriberExport;
use Hyvor\Sdk\Post\Dto\SubscriberImport;
use Hyvor\Sdk\Post\Dto\SubscriberMetadataDefinition;
use Hyvor\Sdk\Post\Dto\SubscribersBulkResponse;
use Hyvor\Sdk\Post\Dto\Template;
use Hyvor\Sdk\Post\Dto\TemplatesPreviewResponse;
use Hyvor\Sdk\Post\Dto\User;
use Hyvor\Sdk\Post\PostClient;
use Hyvor\Sdk\Testing\DtoFixtures;
use Hyvor\Sdk\Testing\FakeHttpClient;
use Hyvor\Sdk\Tests\Support\PostTestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class EndpointsTest extends PostTestCase
{
    private const ID = 5;

    /**
     * @param Closure(PostClient): mixed $call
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
        self::assertSame('https://post.hyvor.com' . ($org ? '' : '') . $path, (string) $request->getUri());
        self::assertSame($org ? '' : (string) self::ID, $request->getHeaderLine('X-Newsletter-Id'));

        $contentType = $request->getHeaderLine('Content-Type');
        match ($body) {
            'json' => self::assertSame('application/json', $contentType),
            'multipart' => self::assertStringStartsWith('multipart/form-data; boundary=', $contentType),
            'none' => self::assertSame('', (string) $request->getBody()),
        };
    }

    /**
     * @return array<string, array{0: Closure(PostClient): mixed, 1: string, 2: string, 3: 'none'|'json'|'multipart', 4: class-string|list{class-string}|'raw'|null, 5?: bool}>
     */
    public static function endpoints(): array
    {
        return [
            'api_keys.list' => [fn (PostClient $c) => $c->newsletter(self::ID)->api_keys->list(), 'GET', '/api/console/api-keys', 'none', [ApiKey::class]],
            'api_keys.create' => [fn (PostClient $c) => $c->newsletter(self::ID)->api_keys->create(['name' => 'x', 'scopes' => []]), 'POST', '/api/console/api-keys', 'json', ApiKey::class],
            'api_keys.regenerate' => [fn (PostClient $c) => $c->newsletter(self::ID)->api_keys->regenerate(5), 'POST', '/api/console/api-keys/5', 'none', ApiKey::class],
            'api_keys.delete' => [fn (PostClient $c) => $c->newsletter(self::ID)->api_keys->delete(5), 'DELETE', '/api/console/api-keys/5', 'none', null],
            'api_keys.update' => [fn (PostClient $c) => $c->newsletter(self::ID)->api_keys->update(5, ['name' => 'x', 'is_enabled' => true, 'scopes' => []]), 'PATCH', '/api/console/api-keys/5', 'json', ApiKey::class],
            'exports.list' => [fn (PostClient $c) => $c->newsletter(self::ID)->exports->list(), 'GET', '/api/console/export', 'none', [SubscriberExport::class]],
            'exports.create' => [fn (PostClient $c) => $c->newsletter(self::ID)->exports->create(), 'POST', '/api/console/export', 'none', SubscriberExport::class],
            'imports.upload' => [fn (PostClient $c) => $c->newsletter(self::ID)->imports->upload(['source' => 'x']), 'POST', '/api/console/imports/upload', 'json', SubscriberImport::class],
            'imports.start' => [fn (PostClient $c) => $c->newsletter(self::ID)->imports->start(5, ['mapping' => []]), 'POST', '/api/console/imports/5', 'json', SubscriberImport::class],
            'imports.list' => [fn (PostClient $c) => $c->newsletter(self::ID)->imports->list(), 'GET', '/api/console/imports', 'none', [SubscriberImport::class]],
            'imports.getLimits' => [fn (PostClient $c) => $c->newsletter(self::ID)->imports->getLimits(), 'GET', '/api/console/imports/limits', 'none', ImportsGetLimitsResponse::class],
            'issues.list' => [fn (PostClient $c) => $c->newsletter(self::ID)->issues->list(), 'GET', '/api/console/issues', 'none', [Issue::class]],
            'issues.create' => [fn (PostClient $c) => $c->newsletter(self::ID)->issues->create(), 'POST', '/api/console/issues', 'none', Issue::class],
            'issues.stats' => [fn (PostClient $c) => $c->newsletter(self::ID)->issues->stats(), 'GET', '/api/console/issues/stats', 'none', IssuesStats::class],
            'issues.get' => [fn (PostClient $c) => $c->newsletter(self::ID)->issues->get(5), 'GET', '/api/console/issues/5', 'none', Issue::class],
            'issues.delete' => [fn (PostClient $c) => $c->newsletter(self::ID)->issues->delete(5), 'DELETE', '/api/console/issues/5', 'none', null],
            'issues.update' => [fn (PostClient $c) => $c->newsletter(self::ID)->issues->update(5, ['lists' => [], 'sending_profile_id' => 1]), 'PATCH', '/api/console/issues/5', 'json', Issue::class],
            'issues.send' => [fn (PostClient $c) => $c->newsletter(self::ID)->issues->send(5), 'POST', '/api/console/issues/5/send', 'none', Issue::class],
            'issues.getTestData' => [fn (PostClient $c) => $c->newsletter(self::ID)->issues->getTestData(5), 'GET', '/api/console/issues/5/test', 'none', IssuesGetTestDataResponse::class],
            'issues.sendTest' => [fn (PostClient $c) => $c->newsletter(self::ID)->issues->sendTest(5, ['emails' => []]), 'POST', '/api/console/issues/5/test', 'json', IssuesSendTestResponse::class],
            'issues.preview' => [fn (PostClient $c) => $c->newsletter(self::ID)->issues->preview(5), 'GET', '/api/console/issues/5/preview', 'none', IssuesPreviewResponse::class],
            'issues.getProgress' => [fn (PostClient $c) => $c->newsletter(self::ID)->issues->getProgress(5), 'GET', '/api/console/issues/5/progress', 'none', null],
            'issues.listSends' => [fn (PostClient $c) => $c->newsletter(self::ID)->issues->listSends(5), 'GET', '/api/console/issues/5/sends', 'none', [Send::class]],
            'issues.getReport' => [fn (PostClient $c) => $c->newsletter(self::ID)->issues->getReport(5), 'GET', '/api/console/issues/5/report', 'none', IssuesGetReportResponse::class],
            'lists.create' => [fn (PostClient $c) => $c->newsletter(self::ID)->lists->create(['name' => 'x']), 'POST', '/api/console/lists', 'json', ListObject::class],
            'lists.delete' => [fn (PostClient $c) => $c->newsletter(self::ID)->lists->delete(5), 'DELETE', '/api/console/lists/5', 'none', null],
            'lists.update' => [fn (PostClient $c) => $c->newsletter(self::ID)->lists->update(5, []), 'PATCH', '/api/console/lists/5', 'json', ListObject::class],
            'media.upload' => [fn (PostClient $c) => $c->newsletter(self::ID)->media->upload(['folder' => 'issue_images']), 'POST', '/api/console/media', 'json', Media::class],
            'get' => [fn (PostClient $c) => $c->newsletter(self::ID)->get(), 'GET', '/api/console/newsletter', 'none', Newsletter::class],
            'delete' => [fn (PostClient $c) => $c->newsletter(self::ID)->delete(), 'DELETE', '/api/console/newsletter', 'none', null],
            'update' => [fn (PostClient $c) => $c->newsletter(self::ID)->update(['name' => 'x', 'subdomain' => 'x', 'id' => 1, 'created_at' => 1, 'is_rtl' => true, 'metadata' => []]), 'PATCH', '/api/console/newsletter', 'json', Newsletter::class],
            'sending_profiles.list' => [fn (PostClient $c) => $c->newsletter(self::ID)->sending_profiles->list(), 'GET', '/api/console/sending-profiles', 'none', [SendingProfile::class]],
            'sending_profiles.create' => [fn (PostClient $c) => $c->newsletter(self::ID)->sending_profiles->create(['from_email' => 'x']), 'POST', '/api/console/sending-profiles', 'json', SendingProfile::class],
            'sending_profiles.delete' => [fn (PostClient $c) => $c->newsletter(self::ID)->sending_profiles->delete(5), 'DELETE', '/api/console/sending-profiles/5', 'none', [SendingProfile::class]],
            'sending_profiles.update' => [fn (PostClient $c) => $c->newsletter(self::ID)->sending_profiles->update(5, ['from_email' => 'x', 'is_default' => true]), 'PATCH', '/api/console/sending-profiles/5', 'json', SendingProfile::class],
            'subscriber_metadata.create' => [fn (PostClient $c) => $c->newsletter(self::ID)->subscriber_metadata->create(['key' => 'x', 'name' => 'x']), 'POST', '/api/console/subscriber-metadata-definitions', 'json', SubscriberMetadataDefinition::class],
            'subscriber_metadata.delete' => [fn (PostClient $c) => $c->newsletter(self::ID)->subscriber_metadata->delete(5), 'DELETE', '/api/console/subscriber-metadata-definitions/5', 'none', null],
            'subscriber_metadata.update' => [fn (PostClient $c) => $c->newsletter(self::ID)->subscriber_metadata->update(5, ['name' => 'x']), 'PATCH', '/api/console/subscriber-metadata-definitions/5', 'json', SubscriberMetadataDefinition::class],
            'subscribers.list' => [fn (PostClient $c) => $c->newsletter(self::ID)->subscribers->list(), 'GET', '/api/console/subscribers', 'none', [Subscriber::class]],
            'subscribers.create' => [fn (PostClient $c) => $c->newsletter(self::ID)->subscribers->create(['email' => 'x', 'listSkipResubscribeOn' => [], 'listResubscribeOnValues' => []]), 'POST', '/api/console/subscribers', 'json', Subscriber::class],
            'subscribers.getByEmail' => [fn (PostClient $c) => $c->newsletter(self::ID)->subscribers->getByEmail('a b'), 'GET', '/api/console/subscribers/email/a%20b', 'none', Subscriber::class],
            'subscribers.resendOptIn' => [fn (PostClient $c) => $c->newsletter(self::ID)->subscribers->resendOptIn(5), 'POST', '/api/console/subscribers/5/resend-opt-in', 'none', null],
            'subscribers.delete' => [fn (PostClient $c) => $c->newsletter(self::ID)->subscribers->delete(5), 'DELETE', '/api/console/subscribers/5', 'none', null],
            'subscribers.bulk' => [fn (PostClient $c) => $c->newsletter(self::ID)->subscribers->bulk(['subscribers_ids' => [], 'action' => 'delete', 'metadata' => []]), 'POST', '/api/console/subscribers/bulk', 'json', SubscribersBulkResponse::class],
            'templates.get' => [fn (PostClient $c) => $c->newsletter(self::ID)->templates->get(), 'GET', '/api/console/templates', 'none', Template::class],
            'templates.update' => [fn (PostClient $c) => $c->newsletter(self::ID)->templates->update([]), 'PATCH', '/api/console/templates', 'json', Template::class],
            'templates.preview' => [fn (PostClient $c) => $c->newsletter(self::ID)->templates->preview([]), 'POST', '/api/console/templates/render', 'json', TemplatesPreviewResponse::class],
            'users.list' => [fn (PostClient $c) => $c->newsletter(self::ID)->users->list(), 'GET', '/api/console/users', 'none', [User::class]],
            'users.create' => [fn (PostClient $c) => $c->newsletter(self::ID)->users->create(['user_id' => 1]), 'POST', '/api/console/users', 'json', User::class],
            'users.delete' => [fn (PostClient $c) => $c->newsletter(self::ID)->users->delete([]), 'DELETE', '/api/console/users', 'json', null],
            'org.domains.list' => [fn (PostClient $c) => $c->org->domains->list(), 'GET', '/api/console/domains', 'none', [Domain::class], true],
            'org.domains.create' => [fn (PostClient $c) => $c->org->domains->create(['domain' => 'x']), 'POST', '/api/console/domains', 'json', Domain::class, true],
            'org.domains.verify' => [fn (PostClient $c) => $c->org->domains->verify(5), 'POST', '/api/console/domains/5/verify', 'none', DomainsVerifyResponse::class, true],
            'org.domains.delete' => [fn (PostClient $c) => $c->org->domains->delete(5), 'DELETE', '/api/console/domains/5', 'none', null, true],
            'org.newsletters.create' => [fn (PostClient $c) => $c->org->newsletters->create(['name' => 'x', 'subdomain' => 'x']), 'POST', '/api/console/newsletters', 'json', Newsletter::class, true],
        ];
    }
}
