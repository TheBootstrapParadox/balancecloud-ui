/** The closest ancestor that scrolls vertically, or the document. */
export default function scrollParent(el: HTMLElement): HTMLElement {
  let node = el.parentElement;
  while (node) {
    if (/(auto|scroll)/.test(getComputedStyle(node).overflowY)) return node;
    node = node.parentElement;
  }
  return document.documentElement;
}
