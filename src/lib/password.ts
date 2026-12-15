const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const DIGITS = '23456789';

function pick(chars: string, random: Uint32Array, index: number): string {
  return chars[(random[index] ?? 0) % chars.length] ?? chars[0] ?? 'a';
}

/** A random temporary password that always satisfies the policy (16 characters, letters and digits, no look-alikes). */
export function generatePassword(length = 16): string {
  const random = new Uint32Array(length);
  crypto.getRandomValues(random);
  const pool = LETTERS + DIGITS;
  const chars = Array.from({ length }, (_, i) =>
    i === 0 ? pick(LETTERS, random, i) : i === 1 ? pick(DIGITS, random, i) : pick(pool, random, i),
  );
  // Fisher-Yates with fresh randomness, so the guaranteed letter and digit are not always first.
  const shuffle = new Uint32Array(length);
  crypto.getRandomValues(shuffle);
  for (let i = length - 1; i > 0; i--) {
    const j = (shuffle[i] ?? 0) % (i + 1);
    [chars[i], chars[j]] = [chars[j] as string, chars[i] as string];
  }
  return chars.join('');
}
