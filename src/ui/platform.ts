const agent = () => (typeof navigator === 'undefined' ? '' : navigator.userAgent);

// iPadOS reports itself as a Mac, so a touch screen is what tells them apart.
const isIpad = () => /iPad/i.test(agent()) || (/Macintosh/i.test(agent()) && navigator.maxTouchPoints > 1);

export const Platform = {
  is: {
    get ipad() { return isIpad(); },
    get ios() { return /iPhone|iPod/i.test(agent()) || isIpad(); },
    get android() { return /Android/i.test(agent()); }
  }
};
