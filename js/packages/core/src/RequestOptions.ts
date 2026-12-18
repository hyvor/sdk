/**
 * Per-request overrides. Unset fields use the client's setting, and `headers`
 * override the resource client's headers.
 */
export interface RequestOptions {
    retryMaxAttempts?: number;
    retryBackoffFactor?: number;
    headers?: Record<string, string>;
    idempotencyKey?: string;
}
