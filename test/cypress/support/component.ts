// Loaded before each component test file. See https://on.cypress.io/configuration
import './commands';

import 'material-icons/iconfont/filled.css';
import 'src/css/app.css';

// Since Cypress v10 we cannot import `config` directly from VTU as Cypress bundles its own version of it
// See https://github.com/cypress-io/cypress/issues/22611
import { VueTestUtils } from 'cypress/vue';
import PrimeVue from 'primevue/config';
import primevueOptions from 'src/ui/primevue';

const { config } = VueTestUtils;

config.global.plugins.push([PrimeVue, primevueOptions]);

// We do want transitions to show when doing visual testing.
config.global.stubs = {};
