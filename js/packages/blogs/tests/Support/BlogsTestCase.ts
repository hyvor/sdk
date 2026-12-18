import { FakeHttpClient, StaticTokenProvider } from '@hyvor/sdk-core';
import { BlogsClient } from '../../src/BlogsClient.js';

export const SUBDOMAIN = 'my-blog';

export function client(httpClient: FakeHttpClient, retryMaxAttempts = 3): BlogsClient {
    return new BlogsClient({
        httpClient,
        tokenProvider: new StaticTokenProvider('test-jwt-token'),
        retryMaxAttempts,
    });
}
