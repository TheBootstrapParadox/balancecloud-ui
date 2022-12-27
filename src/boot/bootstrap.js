import Vue from 'vue';
import { DateTime } from 'luxon';
import Messages from 'src/utils/messages';

window.DateTime = DateTime;

Vue.use(Messages);

window.currencySymbol = '$';

Vue.filter('toCurrency', (value) => {
  if (typeof value !== 'number') {
    return value;
  }
  const formatter = new Intl.NumberFormat('en-US', {
    // style: 'currency',
    // currency: 'USD',
    minimumFractionDigits: 2,
  });
  return currencySymbol + formatter.format(value);
});

Vue.filter('toLocaleDate', (value) => new Date(value).toLocaleDateString());
Vue.filter('initials', (value) => value?.split(' ').map((v) => v.substr(0, 1).toUpperCase()).join(''));
Vue.filter('toMonth', (value, isFull = false) => {
  const date = DateTime.fromJSDate(typeof value === 'string' ? new Date(value) : value).toUTC();
  return date.toFormat(`${isFull ? 'MMMM' : 'MMM'}`);
});
Vue.filter('date', (value) => {
  const date = typeof value === 'string'
    ? DateTime.fromSQL(value, { zone: 'utc' }).toLocal()
    : DateTime.fromJSDate(value, { zone: 'utc' });
  return date.toFormat('f');
});
