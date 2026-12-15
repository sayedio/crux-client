import 'server-only';
import { z } from 'zod';

const serverSchema = z.object({
  API_INTERNAL_URL: z.url({ error: 'API_INTERNAL_URL must be a full URL, e.g. http://localhost:4000' }),
});

const parsed = serverSchema.safeParse({
  API_INTERNAL_URL: (process.env['API_INTERNAL_URL'] ?? 'http://localhost:4000').replace(/\/+$/, ''),
});

if (!parsed.success) {
  throw new Error(`Invalid server environment: ${parsed.error.issues.map((i) => i.message).join('; ')}`);
}

/** Base URL of the Express API as seen from the Next.js server (never exposed to the browser). */
export const serverEnv = parsed.data;
