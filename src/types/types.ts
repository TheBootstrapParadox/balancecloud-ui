import { QSelect } from 'quasar';

export type DoneFn = (callbackFn: () => void, afterFn?: (referrer: QSelect) => void) => void;
export type AbortFn = () => void;