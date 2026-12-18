/**
 * The SDK logs retries as warnings, and request tracing as debug.
 */
export interface Logger {
    debug(message: string, context?: Record<string, unknown>): void;
    warning(message: string, context?: Record<string, unknown>): void;
}

/**
 * The default logger, which discards everything.
 */
export class NullLogger implements Logger {
    debug(): void {
    }

    warning(): void {
    }
}
