import { describe, expect, it } from 'vitest';
import { StaticTokenProvider } from '../src/auth.js';
import {
    ApiException,
    AuthenticationException,
    HyvorApiException,
    NetworkException,
    NotFoundException,
    RateLimitException,
    ServerErrorException,
    ValidationFailedException,
} from '../src/exceptions.js';
import { buildTransport, Transport } from '../src/http.js';
import { FakeHttpClient, jsonResponse } from '../src/testing.js';
import { VERSION } from '../src/version.js';

function makeTransport(http: FakeHttpClient, retryMaxAttempts = 3): Transport {
    return buildTransport({
        product: 'talk',
        tokenProvider: new StaticTokenProvider('test-jwt'),
        httpClient: http,
        retryMaxAttempts,
        retryBackoffFactor: 1,
    });
}

async function catchError(promise: Promise<unknown>): Promise<unknown> {
    try {
        await promise;
    } catch (e) {
        return e;
    }
    throw new Error('Expected an exception.');
}

describe('Transport', () => {
    it('sends an authenticated request and decodes the body', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(200, { id: 1 }));

        const result = await makeTransport(http).request('GET', '/api/console/website');

        expect(result).toEqual({ id: 1 });

        const request = http.requests[0];
        expect(request.method).toBe('GET');
        expect(request.url).toBe('https://talk.hyvor.com/api/console/website');
        expect(request.headers['Authorization']).toBe('Bearer test-jwt');
        expect(request.headers['Accept']).toBe('application/json');
        expect(request.headers['User-Agent']).toBe(`hyvor/sdk-js-talk/${VERSION}`);
        expect(request.body).toBeUndefined();
    });

    it('sends a JSON body', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(200, {}));

        await makeTransport(http).request('POST', '/items', { name: 'x', tags: ['a'] });

        const request = http.requests[0];
        expect(request.headers['Content-Type']).toBe('application/json');
        expect(request.body).toBe('{"name":"x","tags":["a"]}');
    });

    it('decodes an empty success body to null', async () => {
        const http = new FakeHttpClient();
        http.queueResponse({ status: 204, headers: {}, body: '' });

        await expect(makeTransport(http).request('DELETE', '/items/1')).resolves.toBeNull();
    });

    it('sends a multipart body', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(200, {}));

        await makeTransport(http).requestMultipart(
            'POST',
            '/media',
            { name: 'Logo', post_id: null },
            { file: { filename: 'a.png', contents: new Uint8Array([1, 2, 3]), contentType: 'image/png' }, thumbnail: null },
        );

        const request = http.requests[0];
        expect(request.body).toBeUndefined();
        expect(request.headers['Content-Type']).toBeUndefined();

        const form = request.formData!;
        expect(form.get('name')).toBe('Logo');
        expect(form.has('post_id')).toBe(false);
        expect(form.has('thumbnail')).toBe(false);

        const file = form.get('file') as File;
        expect(file.name).toBe('a.png');
        expect(file.type).toBe('image/png');
        expect([...new Uint8Array(await file.arrayBuffer())]).toEqual([1, 2, 3]);
    });

    it('lets request option headers override client headers', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(200, {}));

        await makeTransport(http).request(
            'GET',
            '/items',
            null,
            { headers: { 'X-Auth-User-Email': 'call@example.com' } },
            null,
            { 'X-Auth-User-Email': 'client@example.com', 'X-Project-Id': '42' },
        );

        const request = http.requests[0];
        expect(request.headers['X-Auth-User-Email']).toBe('call@example.com');
        expect(request.headers['X-Project-Id']).toBe('42');
    });

    it('lets an API key override the token provider', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(200, {}));

        await makeTransport(http).request('GET', '/items', null, undefined, 'resource-key');

        expect(http.requests[0].headers['Authorization']).toBe('Bearer resource-key');
    });

    it('throws without credentials', async () => {
        const transport = buildTransport({ product: 'talk', httpClient: new FakeHttpClient() });

        await expect(transport.request('GET', '/items')).rejects.toBeInstanceOf(AuthenticationException);
    });

    it.each([
        [400, ApiException],
        [401, AuthenticationException],
        [403, AuthenticationException],
        [404, NotFoundException],
        [409, ApiException],
        [422, ValidationFailedException],
        [429, RateLimitException],
        [500, ServerErrorException],
        [503, ServerErrorException],
    ])('maps HTTP %i', async (status, exception) => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(status, { message: 'Nope' }));

        const error = await catchError(makeTransport(http, 1).request('GET', '/items'));

        expect(error).toBeInstanceOf(exception);
        expect((error as HyvorApiException).message).toBe('Nope');
        expect((error as HyvorApiException).statusCode).toBe(status);
        expect((error as HyvorApiException).responseBody).toEqual({ message: 'Nope' });
    });

    it('falls back to a generic error message', async () => {
        const http = new FakeHttpClient();
        http.queueResponse({ status: 404, headers: {}, body: 'not json' });

        await expect(makeTransport(http).request('GET', '/items'))
            .rejects.toThrow('GET https://talk.hyvor.com/items returned HTTP 404');
    });

    it('exposes validation errors and does not retry them', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(422, { message: 'Invalid', errors: { domain: ['Taken.'] } }));

        const error = await catchError(makeTransport(http).request('POST', '/items', { domain: 'x' }));

        expect((error as ValidationFailedException).errors).toEqual({ domain: ['Taken.'] });
        expect(http.requests).toHaveLength(1);
    });

    it('retries rate limits and server errors', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(429, {}));
        http.queueResponse(jsonResponse(503, {}));
        http.queueResponse(jsonResponse(200, { ok: true }));

        await expect(makeTransport(http).request('GET', '/items')).resolves.toEqual({ ok: true });
        expect(http.requests).toHaveLength(3);
    });

    it('gives up after retryMaxAttempts', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(500, {}));
        http.queueResponse(jsonResponse(500, {}));

        await expect(makeTransport(http, 2).request('GET', '/items')).rejects.toBeInstanceOf(ServerErrorException);
        expect(http.requests).toHaveLength(2);
    });

    it('lets request options override retryMaxAttempts', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(500, {}));

        await expect(makeTransport(http, 3).request('GET', '/items', null, { retryMaxAttempts: 1 }))
            .rejects.toBeInstanceOf(ServerErrorException);
        expect(http.requests).toHaveLength(1);
    });

    it('surfaces Retry-After when rate limit retries are exhausted', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(429, {}, { 'retry-after': '5' }));

        const error = await catchError(makeTransport(http, 1).request('GET', '/items'));

        expect((error as RateLimitException).retryAfterSeconds).toBe(5);
    });

    it('retries a network error', async () => {
        const http = new FakeHttpClient();
        http.queueError(new Error('connection refused'));
        http.queueResponse(jsonResponse(200, { ok: true }));

        await expect(makeTransport(http).request('GET', '/items')).resolves.toEqual({ ok: true });
    });

    it('throws a NetworkException after retries are exhausted', async () => {
        const http = new FakeHttpClient();
        http.queueError(new Error('timeout'));
        http.queueError(new Error('timeout'));

        await expect(makeTransport(http, 2).request('GET', '/items')).rejects.toBeInstanceOf(NetworkException);
    });

    it('sends the same generated idempotency key on retries', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(503, {}));
        http.queueError(new Error('connection refused'));
        http.queueResponse(jsonResponse(200, {}));

        await makeTransport(http).request('POST', '/items', null, undefined, null, {}, true);

        const key = http.requests[0].headers['X-Idempotency-Key'];
        expect(key).toMatch(/^[0-9a-f]{32}$/);
        expect(http.requests).toHaveLength(3);
        expect(http.requests.map(request => request.headers['X-Idempotency-Key'])).toEqual([key, key, key]);
    });

    it('sends the given idempotency key', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(200, {}));

        await makeTransport(http).request('POST', '/items', null, { idempotencyKey: 'order-1' }, null, {}, true);

        expect(http.requests[0].headers['X-Idempotency-Key']).toBe('order-1');
    });

    it('rejects an idempotency key for an endpoint without idempotency', async () => {
        const http = new FakeHttpClient();

        await expect(makeTransport(http).request('POST', '/items', null, { idempotencyKey: 'order-1' })).rejects.toThrow('does not support idempotency');
        expect(http.requests).toHaveLength(0);
    });
});

describe('buildTransport', () => {
    async function requestUrl(options: { cloudInstance?: string, productUrl?: string }): Promise<string> {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(200, {}));

        await buildTransport({ product: 'relay', tokenProvider: new StaticTokenProvider('jwt'), httpClient: http, ...options })
            .request('GET', '/items');

        return http.requests[0].url;
    }

    it('rejects both a cloud API key and a token provider', () => {
        expect(() => buildTransport({ product: 'talk', cloudApiKey: 'key', tokenProvider: new StaticTokenProvider('jwt') }))
            .toThrow();
    });

    it('resolves the product URL from the cloud instance', async () => {
        await expect(requestUrl({ cloudInstance: 'https://hyvor.example:8443' }))
            .resolves.toBe('https://relay.hyvor.example:8443/items');
    });

    it('lets a product URL override the cloud instance', async () => {
        await expect(requestUrl({ productUrl: 'https://relay.example.com' })).resolves.toBe('https://relay.example.com/items');
    });

    it('exchanges a cloud API key for a token', async () => {
        const http = new FakeHttpClient();
        http.queueResponse(jsonResponse(200, { token: 'exchanged-jwt', expires_in: 3600 }));
        http.queueResponse(jsonResponse(200, {}));

        await buildTransport({ product: 'relay', cloudApiKey: 'cloud-key', httpClient: http }).request('GET', '/items');

        expect(http.requests[0].url).toBe('https://hyvor.com/api/cloud/token');
        expect(http.requests[1].headers['Authorization']).toBe('Bearer exchanged-jwt');
    });
});
