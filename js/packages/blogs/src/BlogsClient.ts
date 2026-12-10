import { Blog } from './Blog.js';
import { Org } from './Org.js';
import { HyvorBaseClient, type HyvorBaseClientOptions } from '@hyvor/sdk-core';

/**
 * The entry point to the Hyvor Blogs SDK.
 *
 * ```ts
 * // org-level access, via a cloud API key
 * const client = new BlogsClient({ cloudApiKey: '...' });
 * client.org.blogs.create(...);
 *
 * // resource-level access, via a per-product API key, no client-level auth needed
 * const client = new BlogsClient();
 * const blog = client.blog(subdomain, 'your-product-api-key');
 *
 * // self-hosted: point directly at your own instance instead of *.hyvor.com
 * const client = new BlogsClient({ tokenProvider: yourTokenProvider, productUrl: 'https://blogs.example.com' });
 * ```
 *
 * See {@link HyvorBaseClient} for the full constructor option docs.
 */
export class BlogsClient extends HyvorBaseClient {
    /**
     * Org-level access to Blogs resources, accessible via `client.org`.
     */
    readonly org: Org;

    constructor(options: HyvorBaseClientOptions = {}) {
        super('blogs', options);
        this.org = new Org(this.transport);
    }

    /**
     * Resource-level access to a single blog.
     *
     * @param subdomain The blog's subdomain.
     * @param apiKey A resource-level API key scoped to this blog. If
     *  omitted, the client's org-level auth is used instead.
     * @param headers Default headers merged into every request made through
     *  the returned client (and its sub-resources). Can be overridden
     *  per-call via `RequestOptions.headers`.
     */
    blog(subdomain: string, apiKey: string | null = null, headers: Record<string, string> = {}): Blog {
        return new Blog(this.transport, subdomain, apiKey, headers);
    }
}
