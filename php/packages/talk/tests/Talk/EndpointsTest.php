<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Tests\Talk;

use Closure;
use Hyvor\Sdk\Talk\Dto\Domain;
use Hyvor\Sdk\Talk\Dto\Mod;
use Hyvor\Sdk\Talk\Dto\WebsitesCreateResponse;
use Hyvor\Sdk\Talk\TalkClient;
use Hyvor\Sdk\Testing\DtoFixtures;
use Hyvor\Sdk\Testing\FakeHttpClient;
use Hyvor\Sdk\Tests\Support\TalkTestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class EndpointsTest extends TalkTestCase
{
    private const ID = 5;

    /**
     * @param Closure(TalkClient): mixed $call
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
        self::assertSame('https://talk.hyvor.com' . ($org ? '' : '/api/console/v1/' . self::ID) . $path, (string) $request->getUri());

        $contentType = $request->getHeaderLine('Content-Type');
        match ($body) {
            'json' => self::assertSame('application/json', $contentType),
            'multipart' => self::assertStringStartsWith('multipart/form-data; boundary=', $contentType),
            'none' => self::assertSame('', (string) $request->getBody()),
        };
    }

    /**
     * @return array<string, array{0: Closure(TalkClient): mixed, 1: string, 2: string, 3: 'none'|'json'|'multipart', 4: class-string|list{class-string}|'raw'|null, 5?: bool}>
     */
    public static function endpoints(): array
    {
        return [
            'domains.update' => [fn (TalkClient $c) => $c->website(self::ID)->domains->update([]), 'POST', '/domains', 'json', [Domain::class]],
            'mods.create' => [fn (TalkClient $c) => $c->website(self::ID)->mods->create(['user_id' => 1]), 'POST', '/mods', 'json', Mod::class],
            'mods.delete' => [fn (TalkClient $c) => $c->website(self::ID)->mods->delete([]), 'DELETE', '/mods', 'json', null],
            'delete' => [fn (TalkClient $c) => $c->website(self::ID)->delete(), 'DELETE', '/website', 'none', null],
            'org.websites.create' => [fn (TalkClient $c) => $c->org->websites->create(['name' => 'x', 'domain' => 'x']), 'POST', '/api/console/v1/websites', 'json', WebsitesCreateResponse::class, true],
        ];
    }
}
