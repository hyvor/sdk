import { FakeHttpClient, jsonResponse } from '@hyvor/sdk-core';
import { describe, expect, it } from 'vitest';
import type { PostClient } from '../src/PostClient.js';
import { MediaFolder } from '../src/Dto.js';
import { client } from './Support/PostTestCase.js';

interface EndpointCase {
    name: string;
    call: (c: PostClient) => Promise<unknown>;
    method: string;
    path: string;
    body: 'none' | 'json' | 'multipart';
    response: 'object' | 'list' | 'raw' | null;
    org?: boolean;
}

const ID = 5;
const newsletter = (c: PostClient) => c.newsletter(ID);

const cases: EndpointCase[] = [
    { name: 'apiKeys.list', call: c => newsletter(c).apiKeys.list(), method: 'GET', path: '/api/console/api-keys', body: 'none', response: 'list' },
    { name: 'apiKeys.create', call: c => newsletter(c).apiKeys.create({ name: 'x', scopes: [] }), method: 'POST', path: '/api/console/api-keys', body: 'json', response: 'object' },
    { name: 'apiKeys.regenerate', call: c => newsletter(c).apiKeys.regenerate(5), method: 'POST', path: '/api/console/api-keys/5', body: 'none', response: 'object' },
    { name: 'apiKeys.delete', call: c => newsletter(c).apiKeys.delete(5), method: 'DELETE', path: '/api/console/api-keys/5', body: 'none', response: null },
    { name: 'apiKeys.update', call: c => newsletter(c).apiKeys.update(5, { name: 'x', is_enabled: true, scopes: [] }), method: 'PATCH', path: '/api/console/api-keys/5', body: 'json', response: 'object' },
    { name: 'exports.list', call: c => newsletter(c).exports.list(), method: 'GET', path: '/api/console/export', body: 'none', response: 'list' },
    { name: 'exports.create', call: c => newsletter(c).exports.create(), method: 'POST', path: '/api/console/export', body: 'none', response: 'object' },
    { name: 'imports.upload', call: c => newsletter(c).imports.upload({ source: 'x' }), method: 'POST', path: '/api/console/imports/upload', body: 'json', response: 'object' },
    { name: 'imports.start', call: c => newsletter(c).imports.start(5, { mapping: {} }), method: 'POST', path: '/api/console/imports/5', body: 'json', response: 'object' },
    { name: 'imports.list', call: c => newsletter(c).imports.list(), method: 'GET', path: '/api/console/imports', body: 'none', response: 'list' },
    { name: 'imports.getLimits', call: c => newsletter(c).imports.getLimits(), method: 'GET', path: '/api/console/imports/limits', body: 'none', response: 'object' },
    { name: 'issues.list', call: c => newsletter(c).issues.list(), method: 'GET', path: '/api/console/issues', body: 'none', response: 'list' },
    { name: 'issues.create', call: c => newsletter(c).issues.create(), method: 'POST', path: '/api/console/issues', body: 'none', response: 'object' },
    { name: 'issues.stats', call: c => newsletter(c).issues.stats(), method: 'GET', path: '/api/console/issues/stats', body: 'none', response: 'object' },
    { name: 'issues.get', call: c => newsletter(c).issues.get(5), method: 'GET', path: '/api/console/issues/5', body: 'none', response: 'object' },
    { name: 'issues.delete', call: c => newsletter(c).issues.delete(5), method: 'DELETE', path: '/api/console/issues/5', body: 'none', response: null },
    { name: 'issues.update', call: c => newsletter(c).issues.update(5, { lists: [], sending_profile_id: 1 }), method: 'PATCH', path: '/api/console/issues/5', body: 'json', response: 'object' },
    { name: 'issues.send', call: c => newsletter(c).issues.send(5), method: 'POST', path: '/api/console/issues/5/send', body: 'none', response: 'object' },
    { name: 'issues.getTestData', call: c => newsletter(c).issues.getTestData(5), method: 'GET', path: '/api/console/issues/5/test', body: 'none', response: 'object' },
    { name: 'issues.sendTest', call: c => newsletter(c).issues.sendTest(5, { emails: [] }), method: 'POST', path: '/api/console/issues/5/test', body: 'json', response: 'object' },
    { name: 'issues.preview', call: c => newsletter(c).issues.preview(5), method: 'GET', path: '/api/console/issues/5/preview', body: 'none', response: 'object' },
    { name: 'issues.getProgress', call: c => newsletter(c).issues.getProgress(5), method: 'GET', path: '/api/console/issues/5/progress', body: 'none', response: null },
    { name: 'issues.listSends', call: c => newsletter(c).issues.listSends(5), method: 'GET', path: '/api/console/issues/5/sends', body: 'none', response: 'list' },
    { name: 'issues.getReport', call: c => newsletter(c).issues.getReport(5), method: 'GET', path: '/api/console/issues/5/report', body: 'none', response: 'object' },
    { name: 'lists.create', call: c => newsletter(c).lists.create({ name: 'x' }), method: 'POST', path: '/api/console/lists', body: 'json', response: 'object' },
    { name: 'lists.delete', call: c => newsletter(c).lists.delete(5), method: 'DELETE', path: '/api/console/lists/5', body: 'none', response: null },
    { name: 'lists.update', call: c => newsletter(c).lists.update(5, {}), method: 'PATCH', path: '/api/console/lists/5', body: 'json', response: 'object' },
    { name: 'media.upload', call: c => newsletter(c).media.upload({ folder: MediaFolder.ISSUE_IMAGES }), method: 'POST', path: '/api/console/media', body: 'json', response: 'object' },
    { name: 'get', call: c => newsletter(c).get(), method: 'GET', path: '/api/console/newsletter', body: 'none', response: 'object' },
    { name: 'delete', call: c => newsletter(c).delete(), method: 'DELETE', path: '/api/console/newsletter', body: 'none', response: null },
    { name: 'update', call: c => newsletter(c).update({ name: 'x', subdomain: 'x', id: 1, created_at: 1, is_rtl: true, metadata: {} }), method: 'PATCH', path: '/api/console/newsletter', body: 'json', response: 'object' },
    { name: 'sendingProfiles.list', call: c => newsletter(c).sendingProfiles.list(), method: 'GET', path: '/api/console/sending-profiles', body: 'none', response: 'list' },
    { name: 'sendingProfiles.create', call: c => newsletter(c).sendingProfiles.create({ from_email: 'x' }), method: 'POST', path: '/api/console/sending-profiles', body: 'json', response: 'object' },
    { name: 'sendingProfiles.delete', call: c => newsletter(c).sendingProfiles.delete(5), method: 'DELETE', path: '/api/console/sending-profiles/5', body: 'none', response: 'list' },
    { name: 'sendingProfiles.update', call: c => newsletter(c).sendingProfiles.update(5, { from_email: 'x', is_default: true }), method: 'PATCH', path: '/api/console/sending-profiles/5', body: 'json', response: 'object' },
    { name: 'subscriberMetadata.create', call: c => newsletter(c).subscriberMetadata.create({ key: 'x', name: 'x' }), method: 'POST', path: '/api/console/subscriber-metadata-definitions', body: 'json', response: 'object' },
    { name: 'subscriberMetadata.delete', call: c => newsletter(c).subscriberMetadata.delete(5), method: 'DELETE', path: '/api/console/subscriber-metadata-definitions/5', body: 'none', response: null },
    { name: 'subscriberMetadata.update', call: c => newsletter(c).subscriberMetadata.update(5, { name: 'x' }), method: 'PATCH', path: '/api/console/subscriber-metadata-definitions/5', body: 'json', response: 'object' },
    { name: 'subscribers.list', call: c => newsletter(c).subscribers.list(), method: 'GET', path: '/api/console/subscribers', body: 'none', response: 'list' },
    { name: 'subscribers.create', call: c => newsletter(c).subscribers.create({ email: 'x', listSkipResubscribeOn: [], listResubscribeOnValues: [] }), method: 'POST', path: '/api/console/subscribers', body: 'json', response: 'object' },
    { name: 'subscribers.getByEmail', call: c => newsletter(c).subscribers.getByEmail('a b'), method: 'GET', path: '/api/console/subscribers/email/a%20b', body: 'none', response: 'object' },
    { name: 'subscribers.resendOptIn', call: c => newsletter(c).subscribers.resendOptIn(5), method: 'POST', path: '/api/console/subscribers/5/resend-opt-in', body: 'none', response: null },
    { name: 'subscribers.delete', call: c => newsletter(c).subscribers.delete(5), method: 'DELETE', path: '/api/console/subscribers/5', body: 'none', response: null },
    { name: 'subscribers.bulk', call: c => newsletter(c).subscribers.bulk({ subscribers_ids: [], action: 'delete', metadata: {} }), method: 'POST', path: '/api/console/subscribers/bulk', body: 'json', response: 'object' },
    { name: 'templates.get', call: c => newsletter(c).templates.get(), method: 'GET', path: '/api/console/templates', body: 'none', response: 'object' },
    { name: 'templates.update', call: c => newsletter(c).templates.update({}), method: 'PATCH', path: '/api/console/templates', body: 'json', response: 'object' },
    { name: 'templates.preview', call: c => newsletter(c).templates.preview({}), method: 'POST', path: '/api/console/templates/render', body: 'json', response: 'object' },
    { name: 'users.list', call: c => newsletter(c).users.list(), method: 'GET', path: '/api/console/users', body: 'none', response: 'list' },
    { name: 'users.create', call: c => newsletter(c).users.create({ user_id: 1 }), method: 'POST', path: '/api/console/users', body: 'json', response: 'object' },
    { name: 'users.delete', call: c => newsletter(c).users.delete({}), method: 'DELETE', path: '/api/console/users', body: 'json', response: null },
    { name: 'org.domains.list', call: c => c.org.domains.list(), method: 'GET', path: '/api/console/domains', body: 'none', response: 'list', org: true },
    { name: 'org.domains.create', call: c => c.org.domains.create({ domain: 'x' }), method: 'POST', path: '/api/console/domains', body: 'json', response: 'object', org: true },
    { name: 'org.domains.verify', call: c => c.org.domains.verify(5), method: 'POST', path: '/api/console/domains/5/verify', body: 'none', response: 'object', org: true },
    { name: 'org.domains.delete', call: c => c.org.domains.delete(5), method: 'DELETE', path: '/api/console/domains/5', body: 'none', response: null, org: true },
    { name: 'org.newsletters.create', call: c => c.org.newsletters.create({ name: 'x', subdomain: 'x' }), method: 'POST', path: '/api/console/newsletters', body: 'json', response: 'object', org: true },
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
        expect(request.url).toBe('https://post.hyvor.com' + (org ? '' : '') + path);
        expect(request.headers['X-Newsletter-Id']).toBe(org ? undefined : String(ID));
        expect(request.body !== undefined).toBe(body === 'json');
        expect(request.formData !== undefined).toBe(body === 'multipart');
    });
});
