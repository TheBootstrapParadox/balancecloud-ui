import { DateTime } from 'luxon';
import { useSettingsStore } from 'src/stores/settingsStore';

window.DateTime = DateTime;

const toCurrency = (value) => {
  if (typeof value !== 'number') {
    return value;
  }
  const formatter = new Intl.NumberFormat('en-US', {
    // style: 'currency',
    // currency: 'USD',
    minimumFractionDigits: 2
  });
  const currencySymbol = useSettingsStore().setting('currency');
  return currencySymbol + formatter.format(value);
};

const toLocaleDate = (value) => new Date(value).toLocaleDateString();
const initials = (value) => value?.split(' ').map((v) => v.substr(0, 1).toUpperCase()).join('');
const toMonth = (value, isFull = false) => {
  const date = DateTime.fromJSDate(typeof value === 'string' ? new Date(value) : value).toUTC();
  return date.toFormat(`${isFull ? 'MMMM' : 'MMM'}`);
};
const toDate = (value) => {
  const date = typeof value === 'string'
    ? DateTime.fromSQL(value, { zone: 'utc' }).toLocal()
    : DateTime.fromJSDate(value, { zone: 'utc' });
  return date.toFormat('D');
};
const toDateTime = (value) => {
  const date = typeof value === 'string'
    ? DateTime.fromSQL(value, { zone: 'utc' }).toLocal()
    : DateTime.fromJSDate(value, { zone: 'utc' });
  return date.toFormat('f');
};

export {
  toCurrency,
  toLocaleDate,
  initials,
  toMonth,
  toDate,
  toDateTime
};

export default {
  toCurrency,
  toLocaleDate,
  initials,
  toMonth,
  toDate,
  toDateTime
};
