import { DateTime } from 'luxon';

export interface FilterBaseData {
  name?: string;
  daysBack?: number;
  showCleared?: boolean;
  showFuture?: boolean;
}

export interface With {
  with?: string[];
}

export interface FilterData extends FilterBaseData {
  minDate?: DateTime;
  maxDate?: DateTime;
}

export interface FilterQueryData extends FilterBaseData, With {
  minDate?: string;
  maxDate?: string;
  skip?: number;
  take?: number;
}
