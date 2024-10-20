/* eslint-disable */

import { Uuid } from "src/types/models";

// https://stackoverflow.com/questions/105034/how-to-create-guid-uuid
const uuid4 = (): Uuid => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
  const r = Math.random() * 16 | 0; const
    v = c == 'x' ? r : (r & 0x3 | 0x8); return v.toString(16);
});

// https://codepen.io/code_monk/pen/FvpfI
const hex = (len = 32): string => {
  const maxlen = 8;
  const min = 16 ** (Math.min(len, maxlen) - 1);
  const max = 16 ** Math.min(len, maxlen) - 1;
  const n = Math.floor(Math.random() * (max - min + 1)) + min;
  let r = n.toString(16);
  while (r.length < len) {
    r += hex(len - maxlen);
  }
  return r;
};

export { uuid4, hex };

export default { uuid4, hex };
