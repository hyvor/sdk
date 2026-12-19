import { FakeHttpClient, jsonResponse } from '@hyvor/sdk-core';
import { describe, expect, it } from 'vitest';
import type { BlogsClient } from '../src/BlogsClient.js';
import { ApiKeyType, CacheClearType, NavigationType, RedirectType, UserRole } from '../src/Dto.js';
import { client } from './Support/BlogsTestCase.js';

interface EndpointCase {
    name: string;
    call: (c: BlogsClient) => Promise<unknown>;
    method: string;
    path: string;
    body: 'none' | 'json' | 'multipart';
    response: 'object' | 'list' | 'raw' | null;
    org?: boolean;
}

const ID = 'x';
const blog = (c: BlogsClient) => c.blog(ID);

const cases: EndpointCase[] = [
    { name: 'apiKeys.list', call: c => blog(c).apiKeys.list(), method: 'GET', path: '/api-keys', body: 'none', response: 'list' },
    { name: 'apiKeys.create', call: c => blog(c).apiKeys.create({ name: 'x', type: ApiKeyType.CONSOLE }), method: 'POST', path: '/api-key', body: 'json', response: 'object' },
    { name: 'apiKeys.delete', call: c => blog(c).apiKeys.delete(5), method: 'DELETE', path: '/api-key/5', body: 'none', response: null },
    { name: 'apiKeys.regenerate', call: c => blog(c).apiKeys.regenerate(5), method: 'PATCH', path: '/api-key/5', body: 'none', response: 'object' },
    { name: 'get', call: c => blog(c).get(), method: 'GET', path: '/blog', body: 'none', response: 'object' },
    { name: 'update', call: c => blog(c).update({}), method: 'PATCH', path: '/blog', body: 'json', response: 'object' },
    { name: 'createVariant', call: c => blog(c).createVariant({ language_id: 1 }), method: 'POST', path: '/blog/variant', body: 'json', response: 'object' },
    { name: 'updateVariant', call: c => blog(c).updateVariant({ language_id: 1 }), method: 'PATCH', path: '/blog/variant', body: 'json', response: 'object' },
    { name: 'deleteCache', call: c => blog(c).deleteCache({ type: CacheClearType.ALL }), method: 'DELETE', path: '/blog/cache', body: 'json', response: null },
    { name: 'languages.list', call: c => blog(c).languages.list(), method: 'GET', path: '/languages', body: 'none', response: 'list' },
    { name: 'languages.create', call: c => blog(c).languages.create({ code: 'x', name: 'x' }), method: 'POST', path: '/language', body: 'json', response: 'object' },
    { name: 'languages.delete', call: c => blog(c).languages.delete(5), method: 'DELETE', path: '/language/5', body: 'none', response: null },
    { name: 'languages.update', call: c => blog(c).languages.update(5, {}), method: 'PATCH', path: '/language/5', body: 'json', response: 'object' },
    { name: 'media.list', call: c => blog(c).media.list(), method: 'GET', path: '/media', body: 'none', response: 'list' },
    { name: 'media.upload', call: c => blog(c).media.upload({ file: { filename: 'a.txt', contents: 'x' } }), method: 'POST', path: '/media', body: 'multipart', response: 'object' },
    { name: 'media.uploadFromUrl', call: c => blog(c).media.uploadFromUrl({ url: 'x' }), method: 'POST', path: '/media/from-url', body: 'json', response: 'object' },
    { name: 'media.delete', call: c => blog(c).media.delete(5), method: 'DELETE', path: '/media/5', body: 'none', response: null },
    { name: 'media.update', call: c => blog(c).media.update(5, { name: 'x' }), method: 'PATCH', path: '/media/5', body: 'json', response: 'object' },
    { name: 'navigations.list', call: c => blog(c).navigations.list(), method: 'GET', path: '/navigations', body: 'none', response: 'list' },
    { name: 'navigations.sort', call: c => blog(c).navigations.sort({ ids: [] }), method: 'PATCH', path: '/navigations/sort', body: 'json', response: null },
    { name: 'navigations.create', call: c => blog(c).navigations.create({ url: 'x', name: 'x', type: NavigationType.HEADER }), method: 'POST', path: '/navigation', body: 'json', response: 'object' },
    { name: 'navigations.delete', call: c => blog(c).navigations.delete(5), method: 'DELETE', path: '/navigation/5', body: 'none', response: null },
    { name: 'navigations.update', call: c => blog(c).navigations.update(5, { url: 'x', type: NavigationType.HEADER }), method: 'PATCH', path: '/navigation/5', body: 'json', response: 'object' },
    { name: 'navigations.createVariant', call: c => blog(c).navigations.createVariant(5, { language_id: 1 }), method: 'POST', path: '/navigation/5/variant', body: 'json', response: 'object' },
    { name: 'navigations.deleteVariant', call: c => blog(c).navigations.deleteVariant(5, { language_id: 1 }), method: 'DELETE', path: '/navigation/5/variant', body: 'json', response: null },
    { name: 'navigations.updateVariant', call: c => blog(c).navigations.updateVariant(5, { language_id: 1, name: 'x' }), method: 'PATCH', path: '/navigation/5/variant', body: 'json', response: 'object' },
    { name: 'posts.list', call: c => blog(c).posts.list(), method: 'GET', path: '/posts', body: 'none', response: 'list' },
    { name: 'posts.listPages', call: c => blog(c).posts.listPages(), method: 'GET', path: '/pages', body: 'none', response: 'list' },
    { name: 'posts.create', call: c => blog(c).posts.create({}), method: 'POST', path: '/post', body: 'json', response: 'object' },
    { name: 'posts.delete', call: c => blog(c).posts.delete(5), method: 'DELETE', path: '/post/5', body: 'none', response: null },
    { name: 'posts.update', call: c => blog(c).posts.update(5, {}), method: 'PATCH', path: '/post/5', body: 'json', response: 'object' },
    { name: 'posts.getPostVariant', call: c => blog(c).posts.getPostVariant(5), method: 'GET', path: '/post/5/variant', body: 'none', response: 'object' },
    { name: 'posts.createVariant', call: c => blog(c).posts.createVariant(5, { language_id: 1 }), method: 'POST', path: '/post/5/variant', body: 'json', response: 'object' },
    { name: 'posts.deleteVariant', call: c => blog(c).posts.deleteVariant(5, { language_id: 1 }), method: 'DELETE', path: '/post/5/variant', body: 'json', response: null },
    { name: 'posts.updateVariant', call: c => blog(c).posts.updateVariant(5, { language_id: 1 }), method: 'PATCH', path: '/post/5/variant', body: 'json', response: 'object' },
    { name: 'posts.publishVariant', call: c => blog(c).posts.publishVariant(5, { post_variant_id: 1 }), method: 'POST', path: '/post/5/variant/publish', body: 'json', response: 'object' },
    { name: 'posts.updatePublishedVariantContent', call: c => blog(c).posts.updatePublishedVariantContent(5, { post_variant_id: 1 }), method: 'POST', path: '/post/5/variant/update-content', body: 'json', response: 'object' },
    { name: 'posts.unpublishVariant', call: c => blog(c).posts.unpublishVariant(5, { post_variant_id: 1 }), method: 'POST', path: '/post/5/variant/unpublish', body: 'json', response: 'object' },
    { name: 'posts.updateTags', call: c => blog(c).posts.updateTags(5, {}), method: 'PATCH', path: '/post/5/tags', body: 'json', response: null },
    { name: 'posts.updateAuthors', call: c => blog(c).posts.updateAuthors(5, {}), method: 'PATCH', path: '/post/5/authors', body: 'json', response: null },
    { name: 'posts.checkSlugAvailability', call: c => blog(c).posts.checkSlugAvailability(5, { language_id: 1, slug: 'x' }), method: 'GET', path: '/post/5/slug-available?language_id=1&slug=x', body: 'none', response: 'object' },
    { name: 'posts.clone', call: c => blog(c).posts.clone(5), method: 'POST', path: '/post/5/clone', body: 'none', response: 'object' },
    { name: 'redirects.list', call: c => blog(c).redirects.list(), method: 'GET', path: '/redirects', body: 'none', response: 'list' },
    { name: 'redirects.create', call: c => blog(c).redirects.create({ dynamic: true, path: 'x', to: 'x', type: RedirectType.PERMANENT }), method: 'POST', path: '/redirect', body: 'json', response: 'object' },
    { name: 'redirects.delete', call: c => blog(c).redirects.delete(5), method: 'DELETE', path: '/redirect/5', body: 'none', response: null },
    { name: 'redirects.update', call: c => blog(c).redirects.update(5, {}), method: 'PATCH', path: '/redirect/5', body: 'json', response: 'object' },
    { name: 'routes.list', call: c => blog(c).routes.list(), method: 'GET', path: '/routes', body: 'none', response: 'list' },
    { name: 'routes.create', call: c => blog(c).routes.create({ name: 'x', match: 'x', template: 'x' }), method: 'POST', path: '/route', body: 'json', response: 'object' },
    { name: 'routes.delete', call: c => blog(c).routes.delete(5), method: 'DELETE', path: '/route/5', body: 'none', response: null },
    { name: 'routes.update', call: c => blog(c).routes.update(5, {}), method: 'PATCH', path: '/route/5', body: 'json', response: 'object' },
    { name: 'tags.list', call: c => blog(c).tags.list(), method: 'GET', path: '/tags', body: 'none', response: 'list' },
    { name: 'tags.create', call: c => blog(c).tags.create({ name: 'x' }), method: 'POST', path: '/tag', body: 'json', response: 'object' },
    { name: 'tags.delete', call: c => blog(c).tags.delete(5), method: 'DELETE', path: '/tag/5', body: 'none', response: null },
    { name: 'tags.update', call: c => blog(c).tags.update(5, {}), method: 'PATCH', path: '/tag/5', body: 'json', response: 'object' },
    { name: 'tags.checkSlugAvailability', call: c => blog(c).tags.checkSlugAvailability(5, { slug: 'x' }), method: 'GET', path: '/tag/5/slug-available?slug=x', body: 'none', response: 'object' },
    { name: 'tags.createVariant', call: c => blog(c).tags.createVariant(5, { language_id: 1 }), method: 'POST', path: '/tag/5/variant', body: 'json', response: 'object' },
    { name: 'tags.deleteVariant', call: c => blog(c).tags.deleteVariant(5, { language_id: 1 }), method: 'DELETE', path: '/tag/5/variant', body: 'json', response: null },
    { name: 'tags.updateVariant', call: c => blog(c).tags.updateVariant(5, { language_id: 1 }), method: 'PATCH', path: '/tag/5/variant', body: 'json', response: 'object' },
    { name: 'users.list', call: c => blog(c).users.list(), method: 'GET', path: '/users', body: 'none', response: 'object' },
    { name: 'users.create', call: c => blog(c).users.create({ hyvor_user_id: 1, role: UserRole.ADMIN }), method: 'POST', path: '/user', body: 'json', response: 'object' },
    { name: 'users.createGuest', call: c => blog(c).users.createGuest({ name: 'x' }), method: 'POST', path: '/user/guest', body: 'json', response: 'object' },
    { name: 'users.delete', call: c => blog(c).users.delete(5), method: 'DELETE', path: '/user/5', body: 'none', response: null },
    { name: 'users.update', call: c => blog(c).users.update(5, {}), method: 'PATCH', path: '/user/5', body: 'json', response: 'object' },
    { name: 'users.checkSlugAvailability', call: c => blog(c).users.checkSlugAvailability(5, { slug: 'x' }), method: 'GET', path: '/user/5/slug-available?slug=x', body: 'none', response: 'object' },
    { name: 'users.createVariant', call: c => blog(c).users.createVariant(5, { language_id: 1 }), method: 'POST', path: '/user/5/variant', body: 'json', response: 'object' },
    { name: 'users.deleteVariant', call: c => blog(c).users.deleteVariant(5, { language_id: 1 }), method: 'DELETE', path: '/user/5/variant', body: 'json', response: null },
    { name: 'users.updateVariant', call: c => blog(c).users.updateVariant(5, { language_id: 1 }), method: 'PATCH', path: '/user/5/variant', body: 'json', response: 'object' },
    { name: 'webhooks.list', call: c => blog(c).webhooks.list(), method: 'GET', path: '/webhooks', body: 'none', response: 'list' },
    { name: 'webhooks.create', call: c => blog(c).webhooks.create({ url: 'x', events: [] }), method: 'POST', path: '/webhook', body: 'json', response: 'object' },
    { name: 'webhooks.delete', call: c => blog(c).webhooks.delete(5), method: 'DELETE', path: '/webhook/5', body: 'none', response: null },
    { name: 'webhooks.update', call: c => blog(c).webhooks.update(5, {}), method: 'PATCH', path: '/webhook/5', body: 'json', response: 'object' },
    { name: 'webhooks.listDeliveries', call: c => blog(c).webhooks.listDeliveries(), method: 'GET', path: '/webhook-deliveries', body: 'none', response: 'list' },
    { name: 'org.blogs.create', call: c => c.org.blogs.create({ name: 'x' }), method: 'POST', path: '/api/console/v0/blog', body: 'json', response: 'object', org: true },
];

describe('every endpoint', () => {
    it.each(cases)('$name', async ({ call, method, path, body, response, org }) => {
        const mock = response === 'object' ? { id: 1 } : response === 'list' ? [{ id: 1 }] : [];
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(200, mock));

        const result = await call(client(http));

        expect(result).toEqual(response === null ? undefined : mock);

        const request = http.requests[0];
        expect(request.method).toBe(method);
        expect(request.url).toBe('https://blogs.hyvor.com' + (org ? '' : `/api/console/v0/blog/${ID}`) + path);
        expect(request.body !== undefined).toBe(body === 'json');
        expect(request.formData !== undefined).toBe(body === 'multipart');
    });
});
