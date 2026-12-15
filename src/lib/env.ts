import { z } from 'zod';

/**
 * Public settings. Safe to import anywhere (client and server).
 * Server-only settings live in `lib/env.server.ts`.
 */
const publicSchema = z.object({
  appName: z.string().default('Crux Doctor Tracker'),
  demoMode: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  demoAccounts: z
    .string()
    .optional()
    .transform((raw, ctx) => {
      if (!raw) return [] as DemoAccount[];
      try {
        const parsed = z
          .array(z.object({ label: z.string(), email: z.string(), password: z.string() }))
          .safeParse(JSON.parse(raw));
        return parsed.success ? parsed.data : ([] as DemoAccount[]);
      } catch {
        ctx.addIssue({ code: 'custom', message: 'NEXT_PUBLIC_DEMO_ACCOUNTS must be valid JSON' });
        return z.NEVER;
      }
    }),
});

export interface DemoAccount {
  label: string;
  email: string;
  password: string;
}

// Next.js inlines `process.env.NEXT_PUBLIC_*` only for literal property access, so read each one by name.
export const publicEnv = publicSchema.parse({
  appName: process.env['NEXT_PUBLIC_APP_NAME'],
  demoMode: process.env['NEXT_PUBLIC_DEMO_MODE'],
  demoAccounts: process.env['NEXT_PUBLIC_DEMO_ACCOUNTS'],
});
