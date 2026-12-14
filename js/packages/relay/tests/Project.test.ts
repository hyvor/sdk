import { FakeHttpClient, jsonResponse } from '@hyvor/sdk-core';
import { describe, expect, it } from 'vitest';
import { ProjectSendType, SendRecipientStatus } from '../src/Dto.js';
import { baseUrl, client, PROJECT_ID } from './Support/RelayTestCase.js';

describe('Project', () => {
    it('sends the project ID in the X-Project-Id header', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(200, {}));

        await client(http).project(PROJECT_ID).webhooks.delete(1);

        const request = http.requests[0];
        expect(request.url).toBe(`${baseUrl()}/webhooks/1`);
        expect(request.headers['X-Project-Id']).toBe(String(PROJECT_ID));
    });

    it('sends project headers with every request', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(200, {}));

        await client(http).project(PROJECT_ID, null, { 'X-Custom': 'value' }).webhooks.delete(1);

        const request = http.requests[0];
        expect(request.headers['X-Custom']).toBe('value');
        expect(request.headers['X-Project-Id']).toBe(String(PROJECT_ID));
    });

    it('does not scope org endpoints to a project', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(201, {}));

        await client(http).org.projects.create({ name: 'My Project', send_type: ProjectSendType.TRANSACTIONAL });

        const request = http.requests[0];
        expect(request.url).toBe(`${baseUrl()}/project`);
        expect(request.headers['X-Project-Id']).toBeUndefined();
    });

    it('lets a resource API key override the client auth', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(200, {}));

        await client(http).project(PROJECT_ID, 'project-api-key').webhooks.delete(1);

        expect(http.requests[0].headers['Authorization']).toBe('Bearer project-api-key');
    });

    it('decodes a nested response', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(200, {
            id: 1,
            subject: 'Welcome',
            recipients: [{ id: 2, type: 'to', address: 'user@example.com', name: '', status: 'bounced', try_count: 1 }],
        }));

        const send = await client(http).project(PROJECT_ID).sends.get(1);

        expect(send.subject).toBe('Welcome');
        expect(send.recipients[0].address).toBe('user@example.com');
        expect(send.recipients[0].status).toBe(SendRecipientStatus.BOUNCED);
    });
});
