/**
 * Light display grouping for E.164 numbers: `+8801712345678` becomes `+880 1712 345678`.
 * Without a country-code table we group the tail in blocks and leave the head alone, which is
 * readable for every region and never invents a wrong national format.
 */
export function formatPhone(e164: string): string {
  const match = /^\+(\d{1,3})(\d{4,})$/.exec(e164);
  if (!match) return e164;
  const [, cc, rest] = match;
  const head = rest!.length > 6 ? rest!.slice(0, rest!.length - 6) : '';
  const tail = rest!.slice(head.length);
  return ['+' + cc, head, tail].filter(Boolean).join(' ');
}

/** `tel:` href. Strips everything that is not a digit or the leading plus. */
export const telHref = (phone: string): string => `tel:${phone.replace(/[^\d+]/g, '')}`;
