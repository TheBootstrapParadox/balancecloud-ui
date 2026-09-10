import { describe, expect, it } from 'vitest';
import { frequencyPhrase } from 'src/utils/frequency';
import type { IteratorType } from 'src/types/models';

const START = '2026-01-05T00:00:00'; // a Monday, day-of-month 5

describe('frequencyPhrase', () => {
  const iterators: IteratorType[] = ['daily', 'weekly', 'monthly', 'yearly'];

  it.each(iterators)('returns a non-empty phrase for iterator "%s" at frequency 1', (iterator) => {
    const phrase = frequencyPhrase(1, iterator, START);
    expect(phrase).not.toBe('');
    expect(phrase).toMatch(/^Every/);
  });

  it.each(iterators)('returns a non-empty phrase for iterator "%s" at frequency 2', (iterator) => {
    const phrase = frequencyPhrase(2, iterator, START);
    expect(phrase).not.toBe('');
    expect(phrase).toContain('Every 2');
  });

  it('renders each iterator correctly', () => {
    expect(frequencyPhrase(1, 'daily', START)).toBe('Every day');
    expect(frequencyPhrase(3, 'daily', START)).toBe('Every 3 days');
    expect(frequencyPhrase(1, 'weekly', START)).toBe('Every week on Monday');
    expect(frequencyPhrase(2, 'weekly', START)).toBe('Every 2 weeks on Monday');
    expect(frequencyPhrase(1, 'monthly', START)).toBe('Every month on the 5th');
    expect(frequencyPhrase(2, 'monthly', START)).toBe('Every 2 months on the 5th');
    expect(frequencyPhrase(1, 'yearly', START)).toBe('Every year');
    expect(frequencyPhrase(2, 'yearly', START)).toBe('Every 2 years');
  });

  it('returns an empty string for an unrecognized iterator instead of throwing', () => {
    expect(() => frequencyPhrase(1, 'hourly' as IteratorType, START)).not.toThrow();
    expect(frequencyPhrase(1, 'hourly' as IteratorType, START)).toBe('');
  });
});
