import { describe, expect, it } from 'vitest';
import { friendlyMessages } from './friendly-resolver';

describe('friendlyMessages', () => {
  it('replaces zod defaults with an instruction and leaves real messages alone', () => {
    const errors = { specialization: { message: 'Invalid key in record' }, name: { message: 'Enter a name' } };
    friendlyMessages(errors);
    expect(errors.specialization.message).toBe('Choose an option');
    expect(errors.name.message).toBe('Enter a name');
  });

  it('does not walk into DOM refs, which contain cycles', () => {
    const input = document.createElement('input');
    const errors = { email: { message: 'Invalid input', ref: input } };
    expect(() => friendlyMessages(errors)).not.toThrow();
    expect(errors.email.message).toBe('Choose an option');
  });

  it('survives circular error objects', () => {
    const a: Record<string, unknown> = { message: 'Invalid value' };
    a['self'] = a;
    expect(() => friendlyMessages({ a })).not.toThrow();
  });
});
