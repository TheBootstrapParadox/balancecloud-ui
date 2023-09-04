import { boot } from 'quasar/wrappers';
import Messages from 'src/utils/messages';

export default boot(({ app }) => {
  app.use(Messages);
});
