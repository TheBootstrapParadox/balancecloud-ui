export default {
  data: () => (
    {
      pageHeight: 0,
    }
  ),
  methods:
  {
    stylePage(offset, height) {
      this.pageHeight = height - offset;
      return {
        height: `${this.pageHeight}px`,
      };
    },
  },
};
