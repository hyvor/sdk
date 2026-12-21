import { CloudApiKeyTokenProvider, TokenProvider } from './auth.js';
import {
    ApiException,
    AuthenticationException,
    HyvorApiException,
    NetworkException,
    NotFoundException,
    RateLimitException,
    ServerErrorException,
    ValidationFailedException,
} from './exceptions.js';
import { Logger, NullLogger } from './logging.js';
import { RequestOptions } from './RequestOptions.js';
import { VERSION } from './version.js';

const BASE_RETRY_DELAY_MS = 200;

export interface HttpRequest {
    method: string;
    url: string;
    headers: Record<string, string>;
    body?: string;
    formData?: FormData;
}

export interface HttpResponse {
    status: number;
    /** lower-cased names */
    headers: Record<string, string>;
    body: string;
}

/**
 * Sends HTTP requests. Implement it to use your own HTTP stack.
 */
export interface HttpClient {
    send(request: HttpRequest): Promise<HttpResponse>;
}

/**
 * The default {@link HttpClient}, using the global `fetch`.
 */
export class FetchHttpClient implements HttpClient {
    async send(request: HttpRequest): Promise<HttpResponse> {
        const response = await fetch(request.url, {
            method: request.method,
            headers: request.headers,
            body: request.formData ?? request.body,
        });

        const headers: Record<string, string> = {};
        response.headers.forEach((value, key) => {
            headers[key] = value;
        });

        return {
            status: response.status,
            headers,
            body: await response.text(),
        };
    }
}

/**
 * @internal
 */
export function mapErrorResponse(response: HttpResponse, requestMethod: string, requestUrl: string): HyvorApiException {
    const statusCode = response.status;
    const body = decodeBody(response.body);

    const message = isRecord(body) && typeof body.message === 'string'
        ? body.message
        : `${requestMethod} ${requestUrl} returned HTTP ${statusCode}`;

    if (statusCode === 422) {
        return new ValidationFailedException(message, normalizeValidationErrors(body), body);
    }
    if (statusCode === 429) {
        return new RateLimitException(message, retryAfterSeconds(response), body);
    }
    if (statusCode === 401 || statusCode === 403) {
        return new AuthenticationException(message, statusCode, body);
    }
    if (statusCode === 404) {
        return new NotFoundException(message, 404, body);
    }
    if (statusCode >= 500) {
        return new ServerErrorException(message, statusCode, body);
    }

    return new ApiException(message, statusCode, body);
}

/**
 * @internal
 */
export function isRetryable(statusCode: number): boolean {
    return statusCode === 429 || statusCode >= 500;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function decodeBody(raw: string): unknown {
    if (raw === '') {
        return null;
    }

    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

function retryAfterSeconds(response: HttpResponse): number | null {
    const header = response.headers['retry-after'];
    return header !== undefined && header !== '' && !isNaN(Number(header)) ? Number(header) : null;
}

function normalizeValidationErrors(body: unknown): Record<string, string[]> {
    if (!isRecord(body) || !isRecord(body.errors)) {
        return {};
    }

    const normalized: Record<string, string[]> = {};

    for (const [field, messages] of Object.entries(body.errors)) {
        if (Array.isArray(messages)) {
            normalized[field] = messages.filter((message): message is string => typeof message === 'string');
        }
    }

    return normalized;
}

/**
 * @internal
 */
export function resolveProductBaseUrl(cloudInstance: string, product: string): string {
    const url = new URL(cloudInstance);
    return `${url.protocol}//${product}.${url.host}`;
}

/**
 * A file to upload.
 */
export interface UploadedFile {
    filename: string;
    contents: Blob | Uint8Array | string;
    contentType?: string;
}

function buildFormData(
    fields: Record<string, string | number | boolean | null | undefined>,
    files: Record<string, UploadedFile | null | undefined>,
): FormData {
    const form = new FormData();

    for (const [name, value] of Object.entries(fields)) {
        if (value !== null && value !== undefined) {
            form.append(name, String(value));
        }
    }

    for (const [name, file] of Object.entries(files)) {
        if (file !== null && file !== undefined) {
            const blob = file.contents instanceof Blob
                ? file.contents
                : new Blob([file.contents], { type: file.contentType ?? 'application/octet-stream' });
            form.append(name, blob, file.filename);
        }
    }

    return form;
}

/**
 * @internal
 */
export function buildQueryString(query: object): string {
    const pairs: string[] = [];

    for (const [name, value] of Object.entries(query)) {
        if (value === null || value === undefined) {
            continue;
        }

        if (Array.isArray(value)) {
            for (const item of value) {
                pairs.push(`${encodeURIComponent(name + '[]')}=${encodeURIComponent(String(item))}`);
            }
            continue;
        }

        pairs.push(`${encodeURIComponent(name)}=${encodeURIComponent(String(value))}`);
    }

    return pairs.length === 0 ? '' : '?' + pairs.join('&');
}

export interface TransportConfig {
    httpClient: HttpClient;
    logger: Logger;
    tokenProvider: TokenProvider | null;
    baseUrl: string;
    defaultRetryMaxAttempts: number;
    defaultRetryBackoffFactor: number;
    userAgent: string;
}

/**
 * Sends API requests, retrying on 429, 5xx and network errors.
 *
 * @internal
 */
export class Transport {

    constructor(private readonly config: TransportConfig) {
    }

    /**
     * DTOs are plain interfaces, so this only casts.
     */
    denormalize<T>(data: unknown): T {
        return data as T;
    }

    denormalizeList<T>(data: unknown): T[] {
        return (data ?? []) as T[];
    }

    /**
     * @throws HyvorApiException
     */
    async request(
        method: string,
        path: string,
        jsonBody: unknown = null,
        options?: RequestOptions,
        apiKeyOverride?: string | null,
        extraHeaders: Record<string, string> = {},
        idempotent: boolean = false,
    ): Promise<unknown> {
        extraHeaders = withIdempotencyKey(extraHeaders, options, idempotent);

        return this.execute(options, () => this.buildRequest(method, path, jsonBody, apiKeyOverride, options, extraHeaders));
    }

    /**
     * @throws HyvorApiException
     */
    async requestMultipart(
        method: string,
        path: string,
        fields: Record<string, string | number | boolean | null | undefined>,
        files: Record<string, UploadedFile | null | undefined>,
        options?: RequestOptions,
        apiKeyOverride?: string | null,
        extraHeaders: Record<string, string> = {},
        idempotent: boolean = false,
    ): Promise<unknown> {
        extraHeaders = withIdempotencyKey(extraHeaders, options, idempotent);

        return this.execute(options, async () => ({
            ...(await this.buildRequest(method, path, null, apiKeyOverride, options, extraHeaders)),
            formData: buildFormData(fields, files),
        }));
    }

    /**
     * @throws HyvorApiException
     */
    private async execute(options: RequestOptions | undefined, buildRequest: () => Promise<HttpRequest>): Promise<unknown> {
        const maxAttempts = Math.max(1, options?.retryMaxAttempts ?? this.config.defaultRetryMaxAttempts);
        const backoffFactor = options?.retryBackoffFactor ?? this.config.defaultRetryBackoffFactor;

        for (let attempt = 1; ; attempt++) {
            const request = await buildRequest();
            let response: HttpResponse;

            try {
                response = await this.config.httpClient.send(request);
            } catch (e) {
                const exception = new NetworkException(e instanceof Error ? e.message : String(e), { cause: e });

                if (attempt < maxAttempts) {
                    await this.waitBeforeRetry(attempt, backoffFactor, null, exception.message);
                    continue;
                }

                throw exception;
            }

            if (response.status >= 200 && response.status < 300) {
                return decodeSuccessBody(response.body);
            }

            const exception = mapErrorResponse(response, request.method, request.url);

            if (isRetryable(response.status) && attempt < maxAttempts) {
                await this.waitBeforeRetry(attempt, backoffFactor, response, exception.message);
                continue;
            }

            throw exception;
        }
    }

    private async buildRequest(
        method: string,
        path: string,
        jsonBody: unknown,
        apiKeyOverride: string | null | undefined,
        options: RequestOptions | undefined,
        extraHeaders: Record<string, string>,
    ): Promise<HttpRequest> {
        const headers: Record<string, string> = {
            'Authorization': `Bearer ${await this.resolveToken(apiKeyOverride)}`,
            'Accept': 'application/json',
            'User-Agent': this.config.userAgent,
        };

        for (const [name, value] of Object.entries({ ...extraHeaders, ...(options?.headers ?? {}) })) {
            headers[name] = value;
        }

        let body: string | undefined;
        if (jsonBody !== null) {
            headers['Content-Type'] = 'application/json';
            body = JSON.stringify(jsonBody);
        }

        return { method, url: this.config.baseUrl + path, headers, body };
    }

    /**
     * @throws AuthenticationException
     */
    private async resolveToken(apiKeyOverride: string | null | undefined): Promise<string> {
        if (apiKeyOverride) {
            return apiKeyOverride;
        }

        if (this.config.tokenProvider) {
            return this.config.tokenProvider.getToken();
        }

        throw new AuthenticationException(
            'No credentials configured. Provide a cloudApiKey/tokenProvider to the client, '
            + 'or pass a resource-level API key when accessing the resource (ex: talk.website(id, apiKey)).',
        );
    }

    private async waitBeforeRetry(attempt: number, backoffFactor: number, response: HttpResponse | null, reason: string): Promise<void> {
        const delayMs = this.computeBackoffDelayMs(attempt, backoffFactor, response);

        this.config.logger.warning('Hyvor SDK: retrying request', { attempt, delayMs, reason });

        await sleep(delayMs);
    }

    private computeBackoffDelayMs(attempt: number, backoffFactor: number, response: HttpResponse | null): number {
        const retryAfter = response ? retryAfterSeconds(response) : null;
        if (retryAfter !== null) {
            return retryAfter * 1000;
        }

        return Math.round(BASE_RETRY_DELAY_MS * backoffFactor ** (attempt - 1));
    }

}

function withIdempotencyKey(
    headers: Record<string, string>,
    options: RequestOptions | undefined,
    idempotent: boolean,
): Record<string, string> {
    const key = options?.idempotencyKey;

    if (!idempotent) {
        if (key !== undefined) {
            throw new Error('This endpoint does not support idempotency. Remove the idempotencyKey request option.');
        }

        return headers;
    }

    return { ...headers, 'X-Idempotency-Key': key ?? generateIdempotencyKey() };
}

function generateIdempotencyKey(): string {
    return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
}

function decodeSuccessBody(raw: string): unknown {
    return raw === '' ? null : JSON.parse(raw);
}

function sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
}

export interface TransportBuilderOptions {
    product: string;
    cloudApiKey?: string | null;
    tokenProvider?: TokenProvider | null;
    productUrl?: string | null;
    logger?: Logger | null;
    httpClient?: HttpClient | null;
    retryMaxAttempts?: number;
    retryBackoffFactor?: number;
    cloudInstance?: string;
}

/**
 * @internal
 */
export function buildTransport(options: TransportBuilderOptions): Transport {
    if (options.cloudApiKey != null && options.tokenProvider != null) {
        throw new Error('Provide either cloudApiKey or tokenProvider, not both.');
    }

    const logger = options.logger ?? new NullLogger();
    const httpClient = options.httpClient ?? new FetchHttpClient();
    const cloudInstance = options.cloudInstance ?? 'https://hyvor.com';

    let tokenProvider = options.tokenProvider ?? null;
    if (tokenProvider === null && options.cloudApiKey) {
        tokenProvider = new CloudApiKeyTokenProvider(options.cloudApiKey, cloudInstance, httpClient, logger);
    }

    return new Transport({
        httpClient,
        logger,
        tokenProvider,
        baseUrl: options.productUrl ?? resolveProductBaseUrl(cloudInstance, options.product),
        defaultRetryMaxAttempts: options.retryMaxAttempts ?? 3,
        defaultRetryBackoffFactor: options.retryBackoffFactor ?? 2.0,
        userAgent: `hyvor/sdk-js-${options.product}/${VERSION}`,
    });
}
