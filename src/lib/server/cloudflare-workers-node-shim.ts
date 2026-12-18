/**
 * Node.js / Docker build shim for `cloudflare:workers`.
 * Only aliased in `vite.config.ts` when `BUILD_TARGET=node`.
 * Exposes `process.env` as `env` so server modules reading `cfEnv` work in Node.js.
 */
export const env: Record<string, any> = typeof process !== 'undefined' ? process.env : {};
export function waitUntil(_promise: Promise<unknown>): void {}
