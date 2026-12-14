import { FakeHttpClient, jsonResponse } from '@hyvor/sdk-core';
import { describe, expect, it } from 'vitest';
import { baseUrl, client, WEBSITE_ID } from './Support/TalkTestCase.js';

describe('Website', () => {
    it('sends the website ID in the path', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(200, []));

        await client(http).website(WEBSITE_ID).domains.update({ domains: ['blog.example.com'] });

        expect(http.requests[0].url).toBe(`${baseUrl()}/domains`);
    });

    it('sends website headers with every request', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(200, {}));

        await client(http).website(WEBSITE_ID, null, { 'X-Auth-User-Email': 'mod@example.com' }).delete();

        expect(http.requests[0].headers['X-Auth-User-Email']).toBe('mod@example.com');
    });

    it('does not scope org endpoints to a website', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(201, {}));

        await client(http).org.websites.create({ name: 'My Blog', domain: 'blog.example.com' });

        expect(http.requests[0].url).toBe('https://talk.hyvor.com/api/console/v1/websites');
    });

    it('lets a resource API key override the client auth', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(200, {}));

        await client(http).website(WEBSITE_ID, 'website-api-key').delete();

        expect(http.requests[0].headers['Authorization']).toBe('Bearer website-api-key');
    });

    it('decodes a nested response', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(201, {
            website: { id: 1, name: 'My Blog' },
            mod: { id: 2, role: 'admin', user: { id: 3, name: 'Owner', username: 'owner', picture_url: null } },
        }));

        const created = await client(http).org.websites.create({ name: 'My Blog', domain: 'blog.example.com' });

        expect(created.website.name).toBe('My Blog');
        expect(created.mod?.user.username).toBe('owner');
    });
});
