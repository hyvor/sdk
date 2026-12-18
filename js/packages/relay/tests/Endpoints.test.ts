import { FakeHttpClient, jsonResponse } from '@hyvor/sdk-core';
import { describe, expect, it } from 'vitest';
import type { RelayClient } from '../src/RelayClient.js';
import { ProjectSendType } from '../src/Dto.js';
import { client } from './Support/RelayTestCase.js';

interface EndpointCase {
    name: string;
    call: (c: RelayClient) => Promise<unknown>;
    method: string;
    path: string;
    body: 'none' | 'json' | 'multipart';
    response: 'object' | 'list' | 'raw' | null;
    org?: boolean;
}

const ID = 5;
const project = (c: RelayClient) => c.project(null, { 'X-Project-Id': String(ID) });

const cases: EndpointCase[] = [
    { name: 'analytics.stats', call: c => project(c).analytics.stats(), method: 'GET', path: '/api/console/analytics/stats', body: 'none', response: 'object' },
    { name: 'analytics.sendsChart', call: c => project(c).analytics.sendsChart(), method: 'GET', path: '/api/console/analytics/sends/chart', body: 'none', response: 'raw' },
    { name: 'apiKeys.list', call: c => project(c).apiKeys.list(), method: 'GET', path: '/api/console/api-keys', body: 'none', response: 'list' },
    { name: 'apiKeys.create', call: c => project(c).apiKeys.create({ name: 'x', scopes: [] }), method: 'POST', path: '/api/console/api-keys', body: 'json', response: 'object' },
    { name: 'apiKeys.delete', call: c => project(c).apiKeys.delete(5), method: 'DELETE', path: '/api/console/api-keys/5', body: 'none', response: null },
    { name: 'apiKeys.update', call: c => project(c).apiKeys.update(5, { name: 'x', is_enabled: true, scopes: [], allowed_ips: [] }), method: 'PATCH', path: '/api/console/api-keys/5', body: 'json', response: 'object' },
    { name: 'domains.list', call: c => project(c).domains.list(), method: 'GET', path: '/api/console/domains', body: 'none', response: 'list' },
    { name: 'domains.create', call: c => project(c).domains.create({ domain: 'x' }), method: 'POST', path: '/api/console/domains', body: 'json', response: 'object' },
    { name: 'domains.delete', call: c => project(c).domains.delete({}), method: 'DELETE', path: '/api/console/domains', body: 'json', response: null },
    { name: 'domains.verify', call: c => project(c).domains.verify({}), method: 'POST', path: '/api/console/domains/verify', body: 'json', response: 'object' },
    { name: 'domains.get', call: c => project(c).domains.get({}), method: 'GET', path: '/api/console/domains/by', body: 'json', response: 'object' },
    { name: 'get', call: c => project(c).get(), method: 'GET', path: '/api/console/project', body: 'none', response: 'object' },
    { name: 'update', call: c => project(c).update({ name: 'x' }), method: 'PATCH', path: '/api/console/project', body: 'json', response: 'object' },
    { name: 'projectUsers.list', call: c => project(c).projectUsers.list(), method: 'GET', path: '/api/console/project-users', body: 'none', response: 'list' },
    { name: 'projectUsers.create', call: c => project(c).projectUsers.create({ user_id: 1, scopes: [] }), method: 'POST', path: '/api/console/project-users', body: 'json', response: 'object' },
    { name: 'projectUsers.deleteAll', call: c => project(c).projectUsers.deleteAll(), method: 'DELETE', path: '/api/console/project-users', body: 'none', response: null },
    { name: 'projectUsers.delete', call: c => project(c).projectUsers.delete(5), method: 'DELETE', path: '/api/console/project-users/5', body: 'none', response: null },
    { name: 'sends.list', call: c => project(c).sends.list(), method: 'GET', path: '/api/console/sends', body: 'none', response: 'list' },
    { name: 'sends.send', call: c => project(c).sends.send({ from: {}, to: [] }), method: 'POST', path: '/api/console/sends', body: 'json', response: 'object' },
    { name: 'sends.get', call: c => project(c).sends.get(5), method: 'GET', path: '/api/console/sends/5', body: 'none', response: 'object' },
    { name: 'sends.retry', call: c => project(c).sends.retry(5, {}), method: 'POST', path: '/api/console/sends/5/retry', body: 'json', response: 'object' },
    { name: 'sends.getByUuid', call: c => project(c).sends.getByUuid('a b'), method: 'GET', path: '/api/console/sends/uuid/a%20b', body: 'none', response: 'object' },
    { name: 'sends.getContent', call: c => project(c).sends.getContent('a b'), method: 'GET', path: '/api/console/sends/uuid/a%20b/content', body: 'none', response: 'object' },
    { name: 'suppressions.list', call: c => project(c).suppressions.list(), method: 'GET', path: '/api/console/suppressions', body: 'none', response: 'list' },
    { name: 'suppressions.delete', call: c => project(c).suppressions.delete(5), method: 'DELETE', path: '/api/console/suppressions/5', body: 'none', response: null },
    { name: 'webhooks.list', call: c => project(c).webhooks.list(), method: 'GET', path: '/api/console/webhooks', body: 'none', response: 'list' },
    { name: 'webhooks.create', call: c => project(c).webhooks.create({ url: 'x', description: 'x', events: [] }), method: 'POST', path: '/api/console/webhooks', body: 'json', response: 'object' },
    { name: 'webhooks.delete', call: c => project(c).webhooks.delete(5), method: 'DELETE', path: '/api/console/webhooks/5', body: 'none', response: null },
    { name: 'webhooks.update', call: c => project(c).webhooks.update(5, { url: 'x', description: 'x', events: [] }), method: 'PATCH', path: '/api/console/webhooks/5', body: 'json', response: 'object' },
    { name: 'webhooks.listDeliveries', call: c => project(c).webhooks.listDeliveries(), method: 'GET', path: '/api/console/webhooks/deliveries', body: 'none', response: 'list' },
    { name: 'org.projects.create', call: c => c.org.projects.create({ name: 'x', send_type: ProjectSendType.TRANSACTIONAL }), method: 'POST', path: '/api/console/projects', body: 'json', response: 'object', org: true },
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
        expect(request.url).toBe('https://relay.hyvor.com' + (org ? '' : '') + path);
        expect(request.headers['X-Project-Id']).toBe(org ? undefined : String(ID));
        expect(request.body !== undefined).toBe(body === 'json');
        expect(request.formData !== undefined).toBe(body === 'multipart');
    });
});
