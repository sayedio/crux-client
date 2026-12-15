import type { Route } from 'next';

/**
 * Typed routes only know literal paths. Paths built from user data or the URL (like a `next` param
 * that was already validated as same-origin) go through this one cast.
 */
export const asRoute = (path: string): Route => path as Route;
