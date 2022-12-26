import Vue from 'vue';
import moment from 'moment';
import Messages from 'src/utils/messages';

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
Vue.filter('toMonth', (value, isFull = false) => moment(value).format(`${isFull ? 'MMMM' : 'MMM'}`));
Vue.filter('initials', (value) => value?.split(' ').map((v) => v.substr(0, 1).toUpperCase()).join(''));
Vue.filter('date', (value) => moment.utc(value).local().format('L LT'));
