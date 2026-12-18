import { FakeHttpClient, StaticTokenProvider } from '@hyvor/sdk-core';
import { RelayClient } from '../../src/RelayClient.js';

export function client(httpClient: FakeHttpClient, retryMaxAttempts = 3): RelayClient {
    return new RelayClient({
        httpClient,
        tokenProvider: new StaticTokenProvider('test-jwt-token'),
        retryMaxAttempts,
    });
}

export function baseUrl(): string {
    return 'https://relay.hyvor.com/api/console';
}
