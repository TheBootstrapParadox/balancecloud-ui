import { DoneFn, AbortFn } from 'src/types/types';

export interface FilterEventParameters {
    val: string;
    update: DoneFn;
    abort: AbortFn;
}

export interface ErrorResponse {
  error: string;
  code: number;
  status: number;
  message: string;
}