/**
 * An Error with a short code, so the failure log (errorCode in lib/log.ts) says what happened instead of a bare "Error".
 * The message is unchanged: code that reads `error.message` keeps working. Created only on a failure path.
 */
export function codedError(code: string, message: string): Error & { code: string } {
    const error = new Error(message) as Error & { code: string };
    error.code = code;
    return error;
}
