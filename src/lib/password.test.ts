import { describe, expect, it } from 'vitest';
import { passwordSchema } from '@/shared';
import { generatePassword } from './password';

describe('generatePassword', () => {
  it('always satisfies the password policy', () => {
    for (let i = 0; i < 200; i++) {
      expect(passwordSchema.safeParse(generatePassword()).success).toBe(true);
    }
  });

  it('honours the requested length and avoids look-alike characters', () => {
    const pw = generatePassword(24);
    expect(pw).toHaveLength(24);
    expect(pw).not.toMatch(/[0O1lI]/);
  });

  it('does not repeat', () => {
    const seen = new Set(Array.from({ length: 50 }, () => generatePassword()));
    expect(seen.size).toBe(50);
  });
});
