import type { FieldValues, Resolver } from 'react-hook-form';

/** Zod's defaults for a missing or unknown choice are not for humans ("Invalid key"). */
const GENERIC = /^(Invalid input|Invalid option|Invalid key|Invalid value)/;

export function friendlyMessages(errors: Record<string, unknown>, seen = new WeakSet<object>()): void {
  if (seen.has(errors)) return;
  seen.add(errors);
  for (const [key, value] of Object.entries(errors)) {
    // `ref` is the field's DOM node or a Controller handle: never walk into it.
    if (key === 'ref' || !value || typeof value !== 'object') continue;
    if (value instanceof Element) continue;
    const entry = value as { message?: unknown };
    if (typeof entry.message === 'string' && GENERIC.test(entry.message)) {
      entry.message = 'Choose an option';
    }
    friendlyMessages(value as Record<string, unknown>, seen);
  }
}

/** Wraps any resolver so its error messages read like instructions. */
export function withFriendlyMessages<T extends FieldValues, C, O>(
  resolver: Resolver<T, C, O>,
): Resolver<T, C, O> {
  return async (values, context, options) => {
    const result = await resolver(values, context, options);
    if (result.errors) friendlyMessages(result.errors as Record<string, unknown>);
    return result;
  };
}
