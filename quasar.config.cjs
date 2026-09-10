/* eslint-env node */

/*
 * This file runs in a Node context (it's NOT transpiled by Babel), so use only
 * the ES6 features that are supported by your Node version. https://node.green/
 */

// Configuration for your app
// https://v2.quasar.dev/quasar-cli-vite/quasar-config-js

const getVendorChunkName = require('./lib/vendor-chunks.cjs');
const { version } = require('./package.json');

function getEnvironmentName(dev) {
  switch (process.env.API) {
    case 'dev':
      return 'dev';
    case 'staging':
      return 'staging';
    case 'prod':
      return 'prod';
    default:
      return dev ? 'dev' : 'prod';
  }
}

function getApiHost(dev) {
  const env = getEnvironmentName(dev);
  switch (env) {
    case 'staging':
      return 'https://staging.balancecloud.app';
    case 'prod':
      return 'https://balancecloud.app';
    default:
      // Allows overriding the dev API host (e.g. when it's published on a
      // non-default port, as docker-compose.yml does) without touching this
      // default for native, non-Docker dev.
      return process.env.API_HOST_OVERRIDE || 'http://localhost:8000';
  }
}

function quasarSetup(ctx) {
  // Custom BalanceCloud settings:
  //  process.env.API
  //    Allowed options, "dev", "staging", "prod"
  //    If not specified, will use ctx.dev or ctx.prod

  // const isDev = process.env.API === 'dev' || ctx.dev;
  // const isStaging = process.env.API === 'staging';
  // const isProd = process.env.API === 'prod' || ctx.prod;

  const environment = getEnvironmentName(ctx.dev);

  const API_HOST = getApiHost(ctx.dev);

  const CLIENT_ID = environment === 'dev' ? 2 : 1;

  const CLIENT_SECRET = environment === 'dev'
    ? 'XXSJXO7qhyW9hTAKQl5J8CfiDNWruzHtJyX4SVkU'
    : '2bKBd5mgvKsotLPR6HVuKmW9RGbwgr4TfIAeqH64';

  console.debug(`\nAPI Base URL: ${API_HOST}\nClient: ${CLIENT_ID}:${CLIENT_SECRET}\n`);

  return {
    supportTS: true,
    // https://v2.quasar.dev/quasar-cli-vite/prefetch-feature
    // preFetch: true,
    // app boot file (/src/boot)
    // --> boot files are part of "main.js"
    // https://v2.quasar.dev/quasar-cli-vite/boot-files
    boot: [
      'pinia',
      'components',
      'messages'
    ],
    // https://v2.quasar.dev/quasar-cli-vite/quasar-config-js#css
    css: [
      'app.scss'
    ],
    // https://github.com/quasarframework/quasar/tree/dev/extras
    extras: [
      // 'ionicons-v4',
      // 'mdi-v5',
      // 'fontawesome-v5',
      // 'eva-icons',
      // 'themify',
      // 'line-awesome',
      'roboto-font',
      'material-icons'
    ],
    // Full list of options: https://v2.quasar.dev/quasar-cli-vite/quasar-config-js#build
    build: {
      target: {
        browser: ['es2020'],
        node: 'node20'
      },

      vueRouterMode: 'hash',
      // vueRouterBase,
      // vueDevtools,
      vueOptionsAPI: true,

      // rebuildCache: true, // rebuilds Vite/linter/etc cache on startup

      // publicPath: '/',
      // analyze: true,
      env: {
        VERSION: version,
        API_HOST,
        API_URL: '/api/v1',
        CLIENT_ID,
        CLIENT_SECRET
      },
      extendViteConf(viteConf) {
        viteConf.build = viteConf.build || {};
        viteConf.build.rollupOptions = viteConf.build.rollupOptions || {};
        viteConf.build.rollupOptions.output = viteConf.build.rollupOptions.output || {};
        viteConf.build.rollupOptions.output.manualChunks = getVendorChunkName;
      }
      // rawDefine: {}
      // ignorePublicFolder: true,
      // minify: false,
      // polyfillModulePreload: true,
      // distDir
      // extendViteConf(viteConf) {
      //   console.debug(viteConf)
      //   VueDevTools();
      // }
      // viteVuePluginOptions: {},

      // vitePlugins: [
      //   [ 'package-name', { ..options.. } ]
      // ]
    },

    // Full list of options: https://v2.quasar.dev/quasar-cli-vite/quasar-config-js#devServer
    devServer: {
      port: 8080,
      open: false
    },

    // https://v2.quasar.dev/quasar-cli-vite/quasar-config-js#framework
    framework: {
      iconSet: 'material-icons', // Quasar icon set
      lang: 'en-US', // Quasar language pack
      config: {
        loadingBar: {
          color: 'primary',
          position: 'bottom',
          size: '5px'
        }
      },
      plugins: [
        'Dark',
        'Dialog',
        'Notify',
        'LoadingBar',
        'LocalStorage',
        'SessionStorage'
      ]
    },

    // animations: 'all', // --- includes all animations
    // https://v1.quasar.dev/options/animations
    animations: [],

    // https://v2.quasar.dev/quasar-cli-vite/developing-ssr/configuring-ssr
    ssr: {
      // ssrPwaHtmlFilename: 'offline.html', // do NOT use index.html as name!
      // will mess up SSR

      // extendSSRWebserverConf (esbuildConf) {},
      // extendPackageJson (json) {},

      pwa: false,

      // manualStoreHydration: true,
      // manualPostHydrationTrigger: true,

      prodPort: 3000, // The default port that the production server should use
      // (gets superseded if process.env.PORT is specified at runtime)

      middlewares: [
        'render' // keep this as last one
      ]
    },

    // https://v2.quasar.dev/quasar-cli-vite/developing-pwa/configuring-pwa
    /* eslint-disable */
    pwa: {
      workboxMode: 'generateSW', // or 'injectManifest'
      injectPwaMetaTags: true, // boolean | (() => string)
      swFilename: 'service-worker.js', // should be .js (as it's the distribution file, not the input file)
      manifestFilename: 'manifest.json',
      useCredentialsForManifestTag: false,
      extendGenerateSWOptions(cfg) {
        cfg.navigateFallback = 'index.html';
        cfg.runtimeCaching = [
          {
            urlPattern: /\/api\/v1\//,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-cache',
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 5 * 60
              },
              networkTimeoutSeconds: 5
            }
          },
          {
            urlPattern: /\/oauth\/token/,
            handler: 'NetworkOnly'
          }
        ];
      },
      // extendInjectManifestOptions(cfg) { },
      // extendManifestJson(json) { },
      // extendPWACustomSWConf(esbuildConf) { }
    },
    /* eslint-enable */

    // https://v2.quasar.dev/quasar-cli-vite/quasar-config-js#sourcefiles
    // sourceFiles: {
    //   rootComponent: 'src/App.vue',
    //   router: 'src/router/index',
    //   store: 'src/store/index',
    //   registerServiceWorker: 'src-pwa/register-service-worker',
    //   serviceWorker: 'src-pwa/custom-service-worker',
    //   pwaManifestFile: 'src-pwa/manifest.json',
    //   electronMain: 'src-electron/electron-main',
    //   electronPreload: 'src-electron/electron-preload'
    // },

    // Full list of options: https://v2.quasar.dev/quasar-cli-vite/developing-cordova-apps/configuring-cordova
    cordova: {
      // noIosLegacyBuildFlag: true, // uncomment only if you know what you are doing
    },

    // Full list of options: https://v2.quasar.dev/quasar-cli-vite/developing-capacitor-apps/configuring-capacitor
    capacitor: {
      hideSplashscreen: true
    },

    // Full list of options: https://v2.quasar.dev/quasar-cli-vite/developing-electron-apps/configuring-electron
    electron: {
      // extendElectronMainConf (esbuildConf)
      // extendElectronPreloadConf (esbuildConf)

      inspectPort: 5858,

      bundler: 'packager', // 'packager' or 'builder'

      packager: {
        // https://github.com/electron-userland/electron-packager/blob/master/docs/api.md#options

        // OS X / Mac App Store
        // appBundleId: '',
        // appCategoryType: '',
        // osxSign: '',
        // protocol: 'myapp://path',

        // Windows only
        // win32metadata: { ... }
      },

      builder: {
        // https://www.electron.build/configuration/configuration
        appId: 'app.balancecloud.app'
      }
    },

    // Full list of options: https://v2.quasar.dev/quasar-cli-vite/developing-browser-extensions/configuring-bex
    bex: {
      contentScripts: [
        'my-content-script'
      ]

      // extendBexScriptsConf (esbuildConf) {}
      // extendBexManifestJson (json) {}
    }
  };
}

module.exports = quasarSetup;
