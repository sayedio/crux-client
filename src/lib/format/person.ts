/** First and last initials, e.g. "Arif Rahman" becomes "AR". */
export function initials(name: string): string {
  const words = name
    .replace(/^dr\.?\s+/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return '?';
  const first = words[0]?.[0] ?? '';
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? '') : '';
  return (first + last).toUpperCase();
}

/** Last word of a name, for sentences like "Removed from Dr. Rahman's list". */
export function surname(name: string): string {
  const words = name.trim().split(/\s+/);
  return words[words.length - 1] ?? name;
}

/** "Dr. Arif Rahman". The prefix is display only and never stored. */
export const withDoctorPrefix = (name: string): string => (/^dr\.?\s/i.test(name) ? name : `Dr. ${name}`);

/** Age label: months under 2 years, otherwise whole years. */
export function formatAge(years: number, dateOfBirth?: string | null): string {
  if (years < 2 && dateOfBirth) {
    const dob = new Date(dateOfBirth);
    const now = new Date();
    const months = Math.max(
      0,
      (now.getFullYear() - dob.getFullYear()) * 12 + (now.getMonth() - dob.getMonth()),
    );
    return `${months} mo`;
  }
  return String(years);
}
