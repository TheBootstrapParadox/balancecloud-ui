/** Apply a change to a select's options, then show them. */
export type DoneFn = (callbackFn: () => void) => void;
/** Give up on a filter and close the menu. */
export type AbortFn = () => void;
