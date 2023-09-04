import Components from 'src/components/000-components';

declare module '@vue/runtime-core' {
  export interface GlobalComponents {
    InputSelect: typeof Components.InputSelect
  }
}
