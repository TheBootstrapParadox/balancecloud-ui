/*
 * This file runs in a Node context (it's NOT transpiled by Babel), so use only
 * the ES6 features that are supported by your Node version. https://node.green/
 */

// Configuration for your app
// https://v1.quasar.dev/quasar-cli/quasar-conf-js
/* eslint-env node */
const ESLintPlugin = require('eslint-webpack-plugin')

module.exports = function (ctx) {

  // Custom BalanceCloud settings:
  //  process.env.API
  //    Allowed options, "dev", "staging", "prod"
  //    If not specified, will use ctx.dev or ctx.prod

  const isDev = process.env.API == 'dev' || ctx.dev
  const isStaging = process.env.API == 'staging'
  const isProd = process.env.API == 'prod' || ctx.prod

  const environment =
    process.env.API == 'staging' ? 'staging'
    : process.env.API == 'prod' ? 'prod'
    : (process.env.API == 'dev') || ctx.dev ? 'dev'
    : 'prod'

  const API_HOST =
    environment == 'staging' ? 'https://staging.balancecloud.app'
    : environment == 'prod' ? 'https://balancecloud.app'
    : 'https://balance.test'

  const CLIENT_SECRET =
    environment == 'dev' ? 'XXSJXO7qhyW9hTAKQl5J8CfiDNWruzHtJyX4SVkU'
    : '2bKBd5mgvKsotLPR6HVuKmW9RGbwgr4TfIAeqH64'

  console.log(`\nAPI Base URL: ${API_HOST}\nClient Secret: ${CLIENT_SECRET}\n`)
  
  return {
    // https://v1.quasar.dev/quasar-cli/supporting-ts
    supportTS: false,

    // https://v1.quasar.dev/quasar-cli/prefetch-feature
    // preFetch: true,

    // app boot file (/src/boot)
    // --> boot files are part of "main.js"
    // https://v1.quasar.dev/quasar-cli/boot-files
    boot: [
      'bootstrap',
    ],

    // https://v1.quasar.dev/quasar-cli/quasar-conf-js#Property%3A-css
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
      // 'roboto-font-latin-ext', // this or either 'roboto-font', NEVER both!

      'roboto-font', // optional, you are not bound to it
      'material-icons', // optional, you are not bound to it
    ],

    // Full list of options: https://v1.quasar.dev/quasar-cli/quasar-conf-js#Property%3A-build
    build: {
      vueRouterMode: 'hash', // available values: 'hash', 'history'

      env: {
        API_HOST,
        API_URL: '/api/v1',
        CLIENT_SECRET,
        CLIENT_ID: 1,
          // Android main is ca-app-pub-0429292532295045~3614871837
          // iOS main is ca-app-pub-0429292532295045~6279142744
          ADMOB_IDS: {
          android: {
            banner: 'ca-app-pub-0429292532295045/4496902183',
            interstitial: 'ca-app-pub-0429292532295045/5618412169',
            reward: 'ca-app-pub-0429292532295045/4508510473'
          },
          ios: {
            banner: 'ca-app-pub-0429292532295045/1594804037',
            interstitial: 'ca-app-pub-0429292532295045/7779926676',
            reward: 'ca-app-pub-0429292532295045/3673160709'
          }
        },
        FIREBASE_CONFIG: {
          apiKey: "AIzaSyDuyj6yp6Tq5ng50P1VApogO_ZCNKC-yxQ",
          authDomain: "balance-your-checkbook.firebaseapp.com",
          databaseURL: "https://balance-your-checkbook.firebaseio.com",
          projectId: "balance-your-checkbook",
          storageBucket: "balance-your-checkbook.appspot.com",
          messagingSenderId: "650692486659",
          appId: "1:650692486659:web:98aa60a31ba09d59371036"
        }
      },

      // transpile: false,

      // Add dependencies for transpiling with Babel (Array of string/regex)
      // (from node_modules, which are by default not transpiled).
      // Applies only if "transpile" is set to true.
      // transpileDependencies: [],

      // rtl: false, // https://v1.quasar.dev/options/rtl-support
      // preloadChunks: true,
      // showProgress: false,
      // gzip: true,
      // analyze: true,

      // Options below are automatically set depending on the env, set them if you want to override
      // extractCSS: false,

      // https://v1.quasar.dev/quasar-cli/handling-webpack
      // "chain" is a webpack-chain object https://github.com/neutrinojs/webpack-chain
      chainWebpack (chain) {
        chain.plugin('eslint-webpack-plugin')
          .use(ESLintPlugin, [{ extensions: [ 'js', 'vue' ] }])
      },
    },

    // Full list of options: https://v1.quasar.dev/quasar-cli/quasar-conf-js#Property%3A-devServer
    devServer: {
      https: false,
      port: 8080,
      open: false // opens browser window automatically
    },

    // https://v1.quasar.dev/quasar-cli/quasar-conf-js#Property%3A-framework
    framework: {
      iconSet: 'material-icons', // Quasar icon set
      lang: 'en-us', // Quasar language pack
      config: {},

      // Possible values for "importStrategy":
      // * 'auto' - (DEFAULT) Auto-import needed Quasar components & directives
      // * 'all'  - Manually specify what to import
      importStrategy: 'auto',

      // For special cases outside of where "auto" importStrategy can have an impact
      // (like functional components as one of the examples),
      // you can manually specify Quasar components/directives to be available everywhere:
      //
      // components: [],
      // directives: [],

      // Quasar plugins
      plugins: [
        'Dialog',
        'Notify',
        'LocalStorage',
        'SessionStorage',
      ]
    },

    // animations: 'all', // --- includes all animations
    // https://v1.quasar.dev/options/animations
    animations: [],

    // https://v1.quasar.dev/quasar-cli/developing-ssr/configuring-ssr
    ssr: {
      pwa: false
    },

    // https://v1.quasar.dev/quasar-cli/developing-pwa/configuring-pwa
    pwa: {
      workboxPluginMode: 'GenerateSW', // 'GenerateSW' or 'InjectManifest'
      workboxOptions: {}, // only for GenerateSW
      manifest: {
        name: `BalanceCloud`,
        short_name: `BalanceCloud`,
        description: `The new BalanceCloud client app using Quasar!`,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#ffffff',
        theme_color: '#027be3',
        icons: [
          {
            src: 'icons/icon-128x128.png',
            sizes: '128x128',
            type: 'image/png'
          },
          {
            src: 'icons/icon-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'icons/icon-256x256.png',
            sizes: '256x256',
            type: 'image/png'
          },
          {
            src: 'icons/icon-384x384.png',
            sizes: '384x384',
            type: 'image/png'
          },
          {
            src: 'icons/icon-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    },

    // Full list of options: https://v1.quasar.dev/quasar-cli/developing-cordova-apps/configuring-cordova
    cordova: {
      // noIosLegacyBuildFlag: true, // uncomment only if you know what you are doing
      iosStatusBarPadding: true,
      backButton: true,
      backButtonExit: ['/signin','/app/accounts']
    },

    // Full list of options: https://v1.quasar.dev/quasar-cli/developing-capacitor-apps/configuring-capacitor
    capacitor: {
      hideSplashscreen: true
    },

    // Full list of options: https://v1.quasar.dev/quasar-cli/developing-electron-apps/configuring-electron
    electron: {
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

        appId: 'balance-cloud'
      },

      // More info: https://v1.quasar.dev/quasar-cli/developing-electron-apps/node-integration
      nodeIntegration: true,

      extendWebpack (/* cfg */) {
        // do something with Electron main process Webpack cfg
        // chainWebpack also available besides this extendWebpack
      }
    }
  }
}
