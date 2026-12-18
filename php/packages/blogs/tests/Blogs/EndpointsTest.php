<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Tests\Blogs;

use Closure;
use Hyvor\Sdk\Blogs\BlogsClient;
use Hyvor\Sdk\Blogs\Dto\ApiKey;
use Hyvor\Sdk\Blogs\Dto\Blog;
use Hyvor\Sdk\Blogs\Dto\BlogGetResponse;
use Hyvor\Sdk\Blogs\Dto\BlogsCreateResponse;
use Hyvor\Sdk\Blogs\Dto\BlogVariant;
use Hyvor\Sdk\Blogs\Dto\Language;
use Hyvor\Sdk\Blogs\Dto\Media;
use Hyvor\Sdk\Blogs\Dto\Navigation;
use Hyvor\Sdk\Blogs\Dto\NavigationVariant;
use Hyvor\Sdk\Blogs\Dto\Post;
use Hyvor\Sdk\Blogs\Dto\PostList;
use Hyvor\Sdk\Blogs\Dto\PostsCheckSlugAvailabilityResponse;
use Hyvor\Sdk\Blogs\Dto\PostsGetPostVariantResponse;
use Hyvor\Sdk\Blogs\Dto\PostVariant;
use Hyvor\Sdk\Blogs\Dto\Redirect;
use Hyvor\Sdk\Blogs\Dto\Route;
use Hyvor\Sdk\Blogs\Dto\Tag;
use Hyvor\Sdk\Blogs\Dto\TagsCheckSlugAvailabilityResponse;
use Hyvor\Sdk\Blogs\Dto\TagVariant;
use Hyvor\Sdk\Blogs\Dto\User;
use Hyvor\Sdk\Blogs\Dto\UsersCheckSlugAvailabilityResponse;
use Hyvor\Sdk\Blogs\Dto\UsersListResponse;
use Hyvor\Sdk\Blogs\Dto\UserVariant;
use Hyvor\Sdk\Blogs\Dto\Webhook;
use Hyvor\Sdk\Blogs\Dto\WebhookDelivery;
use Hyvor\Sdk\Http\UploadedFile;
use Hyvor\Sdk\Testing\DtoFixtures;
use Hyvor\Sdk\Testing\FakeHttpClient;
use Hyvor\Sdk\Tests\Support\BlogsTestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class EndpointsTest extends BlogsTestCase
{
    private const ID = 'x';

    /**
     * @param Closure(BlogsClient): mixed $call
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
        self::assertSame('https://blogs.hyvor.com' . ($org ? '' : '/api/console/v0/blog/' . self::ID) . $path, (string) $request->getUri());

        $contentType = $request->getHeaderLine('Content-Type');
        match ($body) {
            'json' => self::assertSame('application/json', $contentType),
            'multipart' => self::assertStringStartsWith('multipart/form-data; boundary=', $contentType),
            'none' => self::assertSame('', (string) $request->getBody()),
        };
    }

    /**
     * @return array<string, array{0: Closure(BlogsClient): mixed, 1: string, 2: string, 3: 'none'|'json'|'multipart', 4: class-string|list{class-string}|'raw'|null, 5?: bool}>
     */
    public static function endpoints(): array
    {
        return [
            'api_keys.list' => [fn (BlogsClient $c) => $c->blog(self::ID)->api_keys->list(), 'GET', '/api-keys', 'none', [ApiKey::class]],
            'api_keys.create' => [fn (BlogsClient $c) => $c->blog(self::ID)->api_keys->create(['name' => 'x', 'type' => 'console']), 'POST', '/api-key', 'json', ApiKey::class],
            'api_keys.delete' => [fn (BlogsClient $c) => $c->blog(self::ID)->api_keys->delete(5), 'DELETE', '/api-key/5', 'none', null],
            'api_keys.regenerate' => [fn (BlogsClient $c) => $c->blog(self::ID)->api_keys->regenerate(5), 'PATCH', '/api-key/5', 'none', ApiKey::class],
            'get' => [fn (BlogsClient $c) => $c->blog(self::ID)->get(), 'GET', '/blog', 'none', BlogGetResponse::class],
            'update' => [fn (BlogsClient $c) => $c->blog(self::ID)->update([]), 'PATCH', '/blog', 'json', Blog::class],
            'createVariant' => [fn (BlogsClient $c) => $c->blog(self::ID)->createVariant(['language_id' => 1]), 'POST', '/blog/variant', 'json', BlogVariant::class],
            'updateVariant' => [fn (BlogsClient $c) => $c->blog(self::ID)->updateVariant(['language_id' => 1]), 'PATCH', '/blog/variant', 'json', BlogVariant::class],
            'deleteCache' => [fn (BlogsClient $c) => $c->blog(self::ID)->deleteCache(['type' => 'all']), 'DELETE', '/blog/cache', 'json', null],
            'languages.list' => [fn (BlogsClient $c) => $c->blog(self::ID)->languages->list(), 'GET', '/languages', 'none', [Language::class]],
            'languages.create' => [fn (BlogsClient $c) => $c->blog(self::ID)->languages->create(['code' => 'x', 'name' => 'x']), 'POST', '/language', 'json', Language::class],
            'languages.delete' => [fn (BlogsClient $c) => $c->blog(self::ID)->languages->delete(5), 'DELETE', '/language/5', 'none', null],
            'languages.update' => [fn (BlogsClient $c) => $c->blog(self::ID)->languages->update(5, []), 'PATCH', '/language/5', 'json', Language::class],
            'media.list' => [fn (BlogsClient $c) => $c->blog(self::ID)->media->list(), 'GET', '/media', 'none', [Media::class]],
            'media.upload' => [fn (BlogsClient $c) => $c->blog(self::ID)->media->upload(['file' => new UploadedFile('a.txt', 'x')]), 'POST', '/media', 'multipart', Media::class],
            'media.uploadFromUrl' => [fn (BlogsClient $c) => $c->blog(self::ID)->media->uploadFromUrl(['url' => 'x']), 'POST', '/media/from-url', 'json', Media::class],
            'media.delete' => [fn (BlogsClient $c) => $c->blog(self::ID)->media->delete(5), 'DELETE', '/media/5', 'none', null],
            'media.update' => [fn (BlogsClient $c) => $c->blog(self::ID)->media->update(5, ['name' => 'x']), 'PATCH', '/media/5', 'json', Media::class],
            'navigations.list' => [fn (BlogsClient $c) => $c->blog(self::ID)->navigations->list(), 'GET', '/navigations', 'none', [Navigation::class]],
            'navigations.sort' => [fn (BlogsClient $c) => $c->blog(self::ID)->navigations->sort(['ids' => []]), 'PATCH', '/navigations/sort', 'json', null],
            'navigations.create' => [fn (BlogsClient $c) => $c->blog(self::ID)->navigations->create(['url' => 'x', 'name' => 'x', 'type' => 'header']), 'POST', '/navigation', 'json', Navigation::class],
            'navigations.delete' => [fn (BlogsClient $c) => $c->blog(self::ID)->navigations->delete(5), 'DELETE', '/navigation/5', 'none', null],
            'navigations.update' => [fn (BlogsClient $c) => $c->blog(self::ID)->navigations->update(5, ['url' => 'x', 'type' => 'header']), 'PATCH', '/navigation/5', 'json', Navigation::class],
            'navigations.createVariant' => [fn (BlogsClient $c) => $c->blog(self::ID)->navigations->createVariant(5, ['language_id' => 1]), 'POST', '/navigation/5/variant', 'json', NavigationVariant::class],
            'navigations.deleteVariant' => [fn (BlogsClient $c) => $c->blog(self::ID)->navigations->deleteVariant(5, ['language_id' => 1]), 'DELETE', '/navigation/5/variant', 'json', null],
            'navigations.updateVariant' => [fn (BlogsClient $c) => $c->blog(self::ID)->navigations->updateVariant(5, ['language_id' => 1, 'name' => 'x']), 'PATCH', '/navigation/5/variant', 'json', NavigationVariant::class],
            'posts.list' => [fn (BlogsClient $c) => $c->blog(self::ID)->posts->list(), 'GET', '/posts', 'none', [PostList::class]],
            'posts.listPages' => [fn (BlogsClient $c) => $c->blog(self::ID)->posts->listPages(), 'GET', '/pages', 'none', [PostList::class]],
            'posts.create' => [fn (BlogsClient $c) => $c->blog(self::ID)->posts->create([]), 'POST', '/post', 'json', Post::class],
            'posts.delete' => [fn (BlogsClient $c) => $c->blog(self::ID)->posts->delete(5), 'DELETE', '/post/5', 'none', null],
            'posts.update' => [fn (BlogsClient $c) => $c->blog(self::ID)->posts->update(5, []), 'PATCH', '/post/5', 'json', Post::class],
            'posts.getPostVariant' => [fn (BlogsClient $c) => $c->blog(self::ID)->posts->getPostVariant(5), 'GET', '/post/5/variant', 'none', PostsGetPostVariantResponse::class],
            'posts.createVariant' => [fn (BlogsClient $c) => $c->blog(self::ID)->posts->createVariant(5, ['language_id' => 1]), 'POST', '/post/5/variant', 'json', PostVariant::class],
            'posts.deleteVariant' => [fn (BlogsClient $c) => $c->blog(self::ID)->posts->deleteVariant(5, ['language_id' => 1]), 'DELETE', '/post/5/variant', 'json', null],
            'posts.updateVariant' => [fn (BlogsClient $c) => $c->blog(self::ID)->posts->updateVariant(5, ['language_id' => 1]), 'PATCH', '/post/5/variant', 'json', PostVariant::class],
            'posts.publishVariant' => [fn (BlogsClient $c) => $c->blog(self::ID)->posts->publishVariant(5, ['post_variant_id' => 1]), 'POST', '/post/5/variant/publish', 'json', PostVariant::class],
            'posts.updatePublishedVariantContent' => [fn (BlogsClient $c) => $c->blog(self::ID)->posts->updatePublishedVariantContent(5, ['post_variant_id' => 1]), 'POST', '/post/5/variant/update-content', 'json', PostVariant::class],
            'posts.unpublishVariant' => [fn (BlogsClient $c) => $c->blog(self::ID)->posts->unpublishVariant(5, ['post_variant_id' => 1]), 'POST', '/post/5/variant/unpublish', 'json', PostVariant::class],
            'posts.updateTags' => [fn (BlogsClient $c) => $c->blog(self::ID)->posts->updateTags(5, []), 'PATCH', '/post/5/tags', 'json', null],
            'posts.updateAuthors' => [fn (BlogsClient $c) => $c->blog(self::ID)->posts->updateAuthors(5, []), 'PATCH', '/post/5/authors', 'json', null],
            'posts.checkSlugAvailability' => [fn (BlogsClient $c) => $c->blog(self::ID)->posts->checkSlugAvailability(5, ['language_id' => 1, 'slug' => 'x']), 'GET', '/post/5/slug-available?language_id=1&slug=x', 'none', PostsCheckSlugAvailabilityResponse::class],
            'posts.clone' => [fn (BlogsClient $c) => $c->blog(self::ID)->posts->clone(5), 'POST', '/post/5/clone', 'none', Post::class],
            'redirects.list' => [fn (BlogsClient $c) => $c->blog(self::ID)->redirects->list(), 'GET', '/redirects', 'none', [Redirect::class]],
            'redirects.create' => [fn (BlogsClient $c) => $c->blog(self::ID)->redirects->create(['dynamic' => true, 'path' => 'x', 'to' => 'x', 'type' => 'permanent']), 'POST', '/redirect', 'json', Redirect::class],
            'redirects.delete' => [fn (BlogsClient $c) => $c->blog(self::ID)->redirects->delete(5), 'DELETE', '/redirect/5', 'none', null],
            'redirects.update' => [fn (BlogsClient $c) => $c->blog(self::ID)->redirects->update(5, []), 'PATCH', '/redirect/5', 'json', Redirect::class],
            'routes.list' => [fn (BlogsClient $c) => $c->blog(self::ID)->routes->list(), 'GET', '/routes', 'none', [Route::class]],
            'routes.create' => [fn (BlogsClient $c) => $c->blog(self::ID)->routes->create(['name' => 'x', 'match' => 'x', 'template' => 'x']), 'POST', '/route', 'json', Route::class],
            'routes.delete' => [fn (BlogsClient $c) => $c->blog(self::ID)->routes->delete(5), 'DELETE', '/route/5', 'none', null],
            'routes.update' => [fn (BlogsClient $c) => $c->blog(self::ID)->routes->update(5, []), 'PATCH', '/route/5', 'json', Route::class],
            'tags.list' => [fn (BlogsClient $c) => $c->blog(self::ID)->tags->list(), 'GET', '/tags', 'none', [Tag::class]],
            'tags.create' => [fn (BlogsClient $c) => $c->blog(self::ID)->tags->create(['name' => 'x']), 'POST', '/tag', 'json', Tag::class],
            'tags.delete' => [fn (BlogsClient $c) => $c->blog(self::ID)->tags->delete(5), 'DELETE', '/tag/5', 'none', null],
            'tags.update' => [fn (BlogsClient $c) => $c->blog(self::ID)->tags->update(5, []), 'PATCH', '/tag/5', 'json', Tag::class],
            'tags.checkSlugAvailability' => [fn (BlogsClient $c) => $c->blog(self::ID)->tags->checkSlugAvailability(5, ['slug' => 'x']), 'GET', '/tag/5/slug-available?slug=x', 'none', TagsCheckSlugAvailabilityResponse::class],
            'tags.createVariant' => [fn (BlogsClient $c) => $c->blog(self::ID)->tags->createVariant(5, ['language_id' => 1]), 'POST', '/tag/5/variant', 'json', TagVariant::class],
            'tags.deleteVariant' => [fn (BlogsClient $c) => $c->blog(self::ID)->tags->deleteVariant(5, ['language_id' => 1]), 'DELETE', '/tag/5/variant', 'json', null],
            'tags.updateVariant' => [fn (BlogsClient $c) => $c->blog(self::ID)->tags->updateVariant(5, ['language_id' => 1]), 'PATCH', '/tag/5/variant', 'json', TagVariant::class],
            'users.list' => [fn (BlogsClient $c) => $c->blog(self::ID)->users->list(), 'GET', '/users', 'none', UsersListResponse::class],
            'users.create' => [fn (BlogsClient $c) => $c->blog(self::ID)->users->create(['hyvor_user_id' => 1, 'role' => 'admin']), 'POST', '/user', 'json', User::class],
            'users.createGuest' => [fn (BlogsClient $c) => $c->blog(self::ID)->users->createGuest(['name' => 'x']), 'POST', '/user/guest', 'json', User::class],
            'users.delete' => [fn (BlogsClient $c) => $c->blog(self::ID)->users->delete(5), 'DELETE', '/user/5', 'none', null],
            'users.update' => [fn (BlogsClient $c) => $c->blog(self::ID)->users->update(5, []), 'PATCH', '/user/5', 'json', User::class],
            'users.checkSlugAvailability' => [fn (BlogsClient $c) => $c->blog(self::ID)->users->checkSlugAvailability(5, ['slug' => 'x']), 'GET', '/user/5/slug-available?slug=x', 'none', UsersCheckSlugAvailabilityResponse::class],
            'users.createVariant' => [fn (BlogsClient $c) => $c->blog(self::ID)->users->createVariant(5, ['language_id' => 1]), 'POST', '/user/5/variant', 'json', UserVariant::class],
            'users.deleteVariant' => [fn (BlogsClient $c) => $c->blog(self::ID)->users->deleteVariant(5, ['language_id' => 1]), 'DELETE', '/user/5/variant', 'json', null],
            'users.updateVariant' => [fn (BlogsClient $c) => $c->blog(self::ID)->users->updateVariant(5, ['language_id' => 1]), 'PATCH', '/user/5/variant', 'json', UserVariant::class],
            'webhooks.list' => [fn (BlogsClient $c) => $c->blog(self::ID)->webhooks->list(), 'GET', '/webhooks', 'none', [Webhook::class]],
            'webhooks.create' => [fn (BlogsClient $c) => $c->blog(self::ID)->webhooks->create(['url' => 'x', 'events' => []]), 'POST', '/webhook', 'json', Webhook::class],
            'webhooks.delete' => [fn (BlogsClient $c) => $c->blog(self::ID)->webhooks->delete(5), 'DELETE', '/webhook/5', 'none', null],
            'webhooks.update' => [fn (BlogsClient $c) => $c->blog(self::ID)->webhooks->update(5, []), 'PATCH', '/webhook/5', 'json', Webhook::class],
            'webhooks.listDeliveries' => [fn (BlogsClient $c) => $c->blog(self::ID)->webhooks->listDeliveries(), 'GET', '/webhook-deliveries', 'none', [WebhookDelivery::class]],
            'org.blogs.create' => [fn (BlogsClient $c) => $c->org->blogs->create(['name' => 'x']), 'POST', '/api/console/v0/blog', 'json', BlogsCreateResponse::class, true],
        ];
    }
}
