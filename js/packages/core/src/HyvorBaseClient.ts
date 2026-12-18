import { TokenProvider } from './auth.js';
import { HttpClient, Transport, buildTransport } from './http.js';
import { Logger } from './logging.js';

export interface HyvorBaseClientOptions {
    /**
     * A cloud API key, exchanged for a short-lived token. Not available on
     * self-hosted instances.
     */
    cloudApiKey?: string | null;

    /**
     * How the bearer token is obtained.
     */
    tokenProvider?: TokenProvider | null;

    /**
     * The product's URL, ex: `https://talk.example.com` for a self-hosted
     * instance.
     */
    productUrl?: string | null;

    /**
     * @default NullLogger, which discards everything
     */
    logger?: Logger | null;

    /**
     * @default FetchHttpClient, which uses the global `fetch`
     */
    httpClient?: HttpClient | null;

    /**
     * The number of attempts, including the first.
     * @default 3
     */
    retryMaxAttempts?: number;

    /**
     * How much the delay grows after each retry.
     * @default 2.0
     */
    retryBackoffFactor?: number;

    /**
     * The instance product URLs are derived from. For a self-hosted instance,
     * use `productUrl`.
     * @default "https://hyvor.com"
     */
    cloudInstance?: string;
}

/**
 * @internal Use a product client (ex: `TalkClient`) instead.
 */
export abstract class HyvorBaseClient {

    readonly transport: Transport;

    constructor(product: string, options: HyvorBaseClientOptions = {}) {
        this.transport = buildTransport({ product, ...options });
    }

}
