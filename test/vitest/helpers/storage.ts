/** Empty the app's stored preferences between tests. */
export default {
  clear: () => window.localStorage.clear()
};
