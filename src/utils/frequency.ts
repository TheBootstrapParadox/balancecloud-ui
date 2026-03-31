import { DateTime } from 'luxon';
import { IteratorType } from 'src/types/models';

function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0]);
}

export function frequencyPhrase(
  frequency: number,
  iterator: IteratorType,
  start: string
): string {
  const n = frequency;
  const startDate = DateTime.fromISO(start);
  const dayName = startDate.toFormat('cccc');
  const dayOfMonth = startDate.day;

  switch (iterator) {
    case IteratorType.daily:
      return n === 1 ? 'Every day' : `Every ${n} days`;
    case IteratorType.weekly:
      return n === 1 ? `Every week on ${dayName}` : `Every ${n} weeks on ${dayName}`;
    case IteratorType.monthly:
      return n === 1 ? `Every month on the ${ordinal(dayOfMonth)}` : `Every ${n} months on the ${ordinal(dayOfMonth)}`;
    case IteratorType.yearly:
      return n === 1 ? 'Every year' : `Every ${n} years`;
    default:
      return '';
  }
}
