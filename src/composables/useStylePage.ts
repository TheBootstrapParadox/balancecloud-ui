import { ref } from 'vue';

export const useStylePage = () => {
  const pageHeight = ref(0);

  const stylePage = (offset: number, height: number) => {
    pageHeight.value = height - offset;
    return `${pageHeight.value}px`;
  };

  return {
    stylePage,
    pageHeight
  };
};

export default useStylePage;
