/**
 * Creates a promise that rejects after a specified timeout
 * @param ms Timeout in milliseconds
 * @param message Optional error message
 */
export function createTimeout(ms: number, message?: string): Promise<never> {
    return new Promise((_, reject) => {
        setTimeout(() => {
            // A named error with a code: the failure log (errorCode) then says "timeout" instead of a bare "Error".
            const error = new Error(message || `Operation timed out after ${ms}ms`) as Error & { code: string };
            error.name = 'TimeoutError';
            error.code = 'timeout';
            reject(error);
        }, ms);
    });
}

/**
 * Wraps a promise with a timeout
 * @param promise The promise to wrap
 * @param ms Timeout in milliseconds
 * @param message Optional error message
 * @returns The result of the promise if it resolves before timeout
 * @throws Error if the promise doesn't resolve before timeout
 */
export function withTimeout<T>(
    promise: Promise<T>,
    ms: number,
    message?: string
): Promise<T> {
    return Promise.race([
        promise,
        createTimeout(ms, message),
    ]);
}
