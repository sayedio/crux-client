import { describe, expect, it } from 'vitest';
import { formatAge, initials, surname, withDoctorPrefix } from './person';

describe('person formatting', () => {
  it('takes the first and last initials and skips a Dr. prefix', () => {
    expect(initials('Arif Rahman')).toBe('AR');
    expect(initials('Dr. Arif Rahman')).toBe('AR');
    expect(initials('Madonna')).toBe('M');
    expect(initials('   ')).toBe('?');
    expect(initials('Anna Maria Lopez')).toBe('AL');
  });

  it('adds the doctor prefix only once', () => {
    expect(withDoctorPrefix('Arif Rahman')).toBe('Dr. Arif Rahman');
    expect(withDoctorPrefix('Dr. Arif Rahman')).toBe('Dr. Arif Rahman');
    expect(withDoctorPrefix('Dr Arif Rahman')).toBe('Dr Arif Rahman');
  });

  it('finds a surname', () => {
    expect(surname('Arif Rahman')).toBe('Rahman');
    expect(surname('Madonna')).toBe('Madonna');
  });

  it('shows whole years, or months for very young patients', () => {
    expect(formatAge(42)).toBe('42');
    expect(formatAge(5, '2021-01-01')).toBe('5');
    const dob = new Date();
    dob.setMonth(dob.getMonth() - 5);
    expect(formatAge(0, dob.toISOString())).toBe('5 mo');
  });
});
