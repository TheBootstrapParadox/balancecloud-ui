import { createApp } from 'vue';
import { createPinia } from 'pinia';
import PrimeVue from 'primevue/config';
import Ripple from 'primevue/ripple';

import '@fontsource/roboto/300.css';
import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import '@fontsource/roboto/700.css';
import 'material-icons/iconfont/filled.css';
import 'src/css/app.css';

import App from './App.vue';
import components from './components/000-components';
import router from './router';
import messages from './utils/messages';
import registerServiceWorker from './registerServiceWorker';
import primevueOptions from './ui/primevue';
import { dismissDialogs } from './ui/dialog';

const app = createApp(App);

app.use(createPinia());
app.use(PrimeVue, primevueOptions);
app.directive('ripple', Ripple);
Object.entries(components).forEach(([name, component]) => app.component(name, component));
app.use(messages);
app.use(router);
// A dialog belongs to the page it was opened on.
router.afterEach((to, from) => {
  if (to.path !== from.path) dismissDialogs();
});

app.mount('#app');

registerServiceWorker();
