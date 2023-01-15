import { DateTime } from 'luxon';

const mostlyIsoDateString = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;
const sqlDateStringWithoutTimeZone = /^\d{4}-\d{2}-\d{2}\s\d{2}:\d{2}:\d{2}(\.\d{1,3})?$/;

// const isIsoDateInFuture = (isoDate: string): boolean => {
const isIsoDateInFuture = (isoDate) => {
  const now = DateTime.now();
  return DateTime.fromISO(isoDate) > now;
};
// const isSqlDateInFuture = (sqlDate: string): boolean => {
const isSqlDateInFuture = (sqlDate) => {
  const now = DateTime.now();
  let dateObject;
  if (sqlDateStringWithoutTimeZone.test(sqlDate)) {
    dateObject = DateTime.fromSQL(sqlDate, { zone: 'UTC' });
  } else {
    dateObject = DateTime.fromSQL(sqlDate);
  }
  return dateObject > now;
};

// const isInFuture = (date: Date|string): boolean => {
const isInFuture = (date) => {
  const now = DateTime.now();
  switch (typeof date) {
    case 'object':
      if (!(date instanceof Date)) {
        throw new Error('TypeError: Only Date or string are allowed');
      }
      return DateTime.fromObject(date) > now;
    default: // string
      if (mostlyIsoDateString.test(date)) {
        return isIsoDateInFuture(date);
      }

      return isSqlDateInFuture(date);
  }
};

export { isInFuture };
export default isInFuture;
