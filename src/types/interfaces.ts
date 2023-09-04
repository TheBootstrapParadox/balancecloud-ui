import { DoneFn, AbortFn } from 'src/types/types';

export interface FilterEventParameters {
    val: string;
    update: DoneFn;
    abort: AbortFn;
}