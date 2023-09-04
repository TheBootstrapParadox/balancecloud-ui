import { boot } from 'quasar/wrappers';
import Components from 'src/components/000-components';

export default boot(({ app }) => {
  // eslint-disable-next-line no-restricted-syntax
  for (const [name, component] of Object.entries(Components)) {
    app.component(name, component);
  }
});
