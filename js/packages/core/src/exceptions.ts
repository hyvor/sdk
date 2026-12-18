/**
 * Base class of every API error.
 */
export abstract class HyvorApiException extends Error {
    constructor(
        message: string,
        public readonly statusCode: number | null = null,
        public readonly responseBody: unknown = null,
        options?: { cause?: unknown },
    ) {
        super(message, options);
        this.name = this.constructor.name;
    }
}

/**
 * Thrown for an error status with no more specific exception.
 */
export class ApiException extends HyvorApiException {
}

/**
 * Thrown for HTTP 401/403, or when no credentials are configured.
 */
export class AuthenticationException extends HyvorApiException {
}

/**
 * Thrown for HTTP 404.
 */
export class NotFoundException extends HyvorApiException {
}

/**
 * Thrown for HTTP 5xx.
 */
export class ServerErrorException extends HyvorApiException {
}

/**
 * Thrown for HTTP 422.
 */
export class ValidationFailedException extends HyvorApiException {
    /**
     * @param errors field name => error messages
     */
    constructor(
        message: string,
        public readonly errors: Record<string, string[]> = {},
        responseBody: unknown = null,
    ) {
        super(message, 422, responseBody);
    }
}

/**
 * Thrown for HTTP 429.
 */
export class RateLimitException extends HyvorApiException {
    constructor(
        message: string,
        public readonly retryAfterSeconds: number | null = null,
        responseBody: unknown = null,
    ) {
        super(message, 429, responseBody);
    }
}

/**
 * Thrown when a request couldn't be sent (connection failure, timeout, ...).
 */
export class NetworkException extends HyvorApiException {
    constructor(message: string, options?: { cause?: unknown }) {
        super(message, null, null, options);
    }
}
