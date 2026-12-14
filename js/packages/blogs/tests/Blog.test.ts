import { FakeHttpClient, jsonResponse } from '@hyvor/sdk-core';
import { describe, expect, it } from 'vitest';
import { BlogType } from '../src/Dto.js';
import { client, SUBDOMAIN } from './Support/BlogsTestCase.js';

describe('Blog', () => {
    it('sends the subdomain escaped in the path', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(200, {}));

        await client(http).blog('a/b c').tags.delete(7);

        expect(http.requests[0].url).toBe('https://blogs.hyvor.com/api/console/v0/blog/a%2Fb%20c/tag/7');
    });

    it('sends blog headers with every request', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(200, {}));

        await client(http).blog(SUBDOMAIN, null, { 'X-Custom': 'value' }).tags.delete(7);

        expect(http.requests[0].headers['X-Custom']).toBe('value');
    });

    it('does not scope org endpoints to a blog', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(201, {}));

        await client(http).org.blogs.create({ name: 'New Blog', subdomain: 'new-blog' });

        expect(http.requests[0].url).toBe('https://blogs.hyvor.com/api/console/v0/blog');
    });

    it('lets a resource API key override the client auth', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(200, {}));

        await client(http).blog(SUBDOMAIN, 'blog-api-key').tags.delete(7);

        expect(http.requests[0].headers['Authorization']).toBe('Bearer blog-api-key');
    });

    it('decodes a nested response', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(201, { blog: { id: 1, subdomain: 'new-blog', type: 'default' }, warnings: [] }));

        const created = await client(http).org.blogs.create({ name: 'New Blog', subdomain: 'new-blog' });

        expect(created.blog.subdomain).toBe('new-blog');
        expect(created.blog.type).toBe(BlogType.DEFAULT);
    });
});
