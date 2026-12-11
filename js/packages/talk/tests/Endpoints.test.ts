import { FakeHttpClient, jsonResponse } from '@hyvor/sdk-core';
import { describe, expect, it } from 'vitest';
import type { TalkClient } from '../src/TalkClient.js';
import { client } from './Support/TalkTestCase.js';

interface EndpointCase {
    name: string;
    call: (c: TalkClient) => Promise<unknown>;
    method: string;
    path: string;
    body: 'none' | 'json' | 'multipart';
    response: 'object' | 'list' | 'raw' | null;
    org?: boolean;
}

const ID = 5;
const website = (c: TalkClient) => c.website(ID);

const cases: EndpointCase[] = [
    { name: 'domains.update', call: c => website(c).domains.update({}), method: 'POST', path: '/domains', body: 'json', response: 'list' },
    { name: 'mods.create', call: c => website(c).mods.create({ user_id: 1 }), method: 'POST', path: '/mods', body: 'json', response: 'object' },
    { name: 'mods.delete', call: c => website(c).mods.delete({}), method: 'DELETE', path: '/mods', body: 'json', response: null },
    { name: 'delete', call: c => website(c).delete(), method: 'DELETE', path: '/website', body: 'none', response: null },
    { name: 'org.websites.create', call: c => c.org.websites.create({ name: 'x', domain: 'x' }), method: 'POST', path: '/api/console/v1/websites', body: 'json', response: 'object', org: true },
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
        expect(request.url).toBe('https://talk.hyvor.com' + (org ? '' : `/api/console/v1/${ID}`) + path);
        expect(request.body !== undefined).toBe(body === 'json');
        expect(request.formData !== undefined).toBe(body === 'multipart');
    });
});
