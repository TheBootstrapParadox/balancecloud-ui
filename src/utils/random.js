// https://stackoverflow.com/questions/105034/how-to-create-guid-uuid
const uuid4 = () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
  var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8); return v.toString(16);
});

// https://codepen.io/code_monk/pen/FvpfI
const hex = (len) => {
  if (undefined == len) len = 32;
  let maxlen = 8;
  let min = Math.pow(16,Math.min(len,maxlen) - 1);
  let max = Math.pow(16,Math.min(len,maxlen)) - 1;
  let n = Math.floor( Math.random() * (max-min+1) ) + min;
  let r = n.toString(16);
  while ( r.length < len ) {
     r = r + hex( len - maxlen );
  }
  return r;
};

export { uuid4, hex };

export default { uuid4, hex };
