import 'server-only';
import { cookies } from 'next/headers';
import { isValidTimeZone, TZ_COOKIE } from './tz';

/** The viewer's time zone as reported by the browser, or UTC before the cookie exists. */
export async function getRequestTimeZone(): Promise<string> {
  const value = (await cookies()).get(TZ_COOKIE)?.value;
  const tz = value ? decodeURIComponent(value) : undefined;
  return isValidTimeZone(tz) ? tz : 'UTC';
}
