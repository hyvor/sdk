import { FakeHttpClient, jsonResponse } from '@hyvor/sdk-core';
import { describe, expect, it } from 'vitest';
import { IssueStatus } from '../src/Dto.js';
import { baseUrl, client, NEWSLETTER_ID } from './Support/PostTestCase.js';

describe('Newsletter', () => {
    it('sends the newsletter ID in the X-Newsletter-Id header', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(200, {}));

        await client(http).newsletter(NEWSLETTER_ID).issues.delete(1);

        const request = http.requests[0];
        expect(request.url).toBe(`${baseUrl()}/issues/1`);
        expect(request.headers['X-Newsletter-Id']).toBe(String(NEWSLETTER_ID));
    });

    it('sends newsletter headers with every request', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(200, {}));

        await client(http).newsletter(NEWSLETTER_ID, null, { 'X-Custom': 'value' }).issues.delete(1);

        const request = http.requests[0];
        expect(request.headers['X-Custom']).toBe('value');
        expect(request.headers['X-Newsletter-Id']).toBe(String(NEWSLETTER_ID));
    });

    it('does not scope org endpoints to a newsletter', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(201, {}));

        await client(http).org.newsletters.create({ name: 'My Newsletter', subdomain: 'my-newsletter' });

        const request = http.requests[0];
        expect(request.url).toBe(`${baseUrl()}/newsletters`);
        expect(request.headers['X-Newsletter-Id']).toBeUndefined();
    });

    it('lets a resource API key override the client auth', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(200, {}));

        await client(http).newsletter(NEWSLETTER_ID, 'newsletter-api-key').issues.delete(1);

        expect(http.requests[0].headers['Authorization']).toBe('Bearer newsletter-api-key');
    });

    it('decodes a nested response', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(200, { id: 1, subject: 'Hello', status: 'sent', lists: [1, 2] }));

        const issue = await client(http).newsletter(NEWSLETTER_ID).issues.get(1);

        expect(issue.subject).toBe('Hello');
        expect(issue.status).toBe(IssueStatus.SENT);
        expect(issue.lists).toEqual([1, 2]);
    });
});
