// Configuration for your app
// https://v1.quasar.dev/quasar-cli/quasar-conf-js
/* eslint-env node */
const ESLintPlugin = require('eslint-webpack-plugin');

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
      return 'http://localhost:8000';
  }
}

function getAdmobIdsForPlatform(adPlatform) {
  switch (adPlatform) {
    case 'dev':
      return {
        android: {
          banner: 'ca-app-pub-3940256099942544/6300978111',
          interstitial: 'ca-app-pub-3940256099942544/1033173712',
          reward: 'ca-app-pub-3940256099942544/5224354917'
        },
        ios: {
          banner: 'ca-app-pub-3940256099942544/2934735716',
          interstitial: 'ca-app-pub-3940256099942544/4411468910',
          reward: 'ca-app-pub-3940256099942544/1712485313'
        }
      };
    case 'android':
      return {
        android: {
          banner: 'ca-app-pub-7932351103067524/3394616260',
          interstitial: 'ca-app-pub-7932351103067524/5829207917',
          reward: 'ca-app-pub-7932351103067524/4470866542'
        }
      };
    case 'ios':
      return {
        ios: {
          banner: 'ca-app-pub-7932351103067524/7176936847',
          interstitial: 'ca-app-pub-7932351103067524/9983897731',
          reward: 'ca-app-pub-7932351103067524/4731571053'
        }
      };
    default:
      return {};
  }
}

function getDeviceAppEvents(platform) {
  switch (platform) {
    case 'ios':
      return {
        pause: 'resign',
        resume: 'active'
      };
    case 'android':
      return {
        pause: 'pause',
        resume: 'resume'
      };
    default:
      // For debugging purposes
      return {
        pause: 'pause',
        resume: 'resume'
      };
  }
}

module.exports = function quasarSetup(ctx) {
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

  const adPlatform = process.env.ADS === 'test'
    ? 'dev'
    : ctx.targetName;

  // Android main is ca-app-pub-7932351103067524~3227434610
  // iOS main is ca-app-pub-7932351103067524~3035862923
  const ADMOB_IDS = getAdmobIdsForPlatform(adPlatform);

  const ADSENSE_CLIENT_ID = 'ca-pub-0429292532295045';

  const FIREBASE_CONFIG = {
    apiKey: 'AIzaSyDuyj6yp6Tq5ng50P1VApogO_ZCNKC-yxQ',
    authDomain: 'balance-your-checkbook.firebaseapp.com',
    databaseURL: 'https://balance-your-checkbook.firebaseio.com',
    projectId: 'balance-your-checkbook',
    storageBucket: 'balance-your-checkbook.appspot.com',
    messagingSenderId: '650692486659',
    appId: '1:650692486659:web:98aa60a31ba09d59371036'
  };

  const DEVICE_APP_EVENTS = getDeviceAppEvents(ctx.targetName);

  console.debug(`\nAPI Base URL: ${API_HOST}\nClient: ${CLIENT_ID}:${CLIENT_SECRET}\n`);

  return {
    supportTS: true,
    // https://v1.quasar.dev/quasar-cli/prefetch-feature
    // preFetch: true,
    boot: [
      'bootstrap',
      'components',
      'messages'
    ],
    css: [
      'app.scss'
    ],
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
    build: {
      vueRouterMode: 'hash',

      env: {
        VERSION: version,
        API_HOST,
        API_URL: '/api/v1',
        CLIENT_ID,
        CLIENT_SECRET,
        DEVICE_APP_EVENTS,
        ADMOB_IDS,
        ADSENSE_CLIENT_ID,
        FIREBASE_CONFIG
      },

      // https://v1.quasar.dev/quasar-cli/handling-webpack
      // "chain" is a webpack-chain object https://github.com/neutrinojs/webpack-chain
      chainWebpack(chain) {
        chain.plugin('eslint-webpack-plugin')
          .use(ESLintPlugin, [{ extensions: ['js', 'vue'] }]);
      }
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
      lang: 'en-US', // Quasar language pack
      config: {
        loadingBar: {
          color: 'primary',
          position: 'bottom',
          size: '5px'
        }
      },
      importStrategy: 'auto',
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
    animations: 'all',

    // https://v1.quasar.dev/quasar-cli/developing-ssr/configuring-ssr
    ssr: {
      pwa: false
    },

    // https://v1.quasar.dev/quasar-cli/developing-pwa/configuring-pwa
    pwa: {
      workboxPluginMode: 'GenerateSW', // 'GenerateSW' or 'InjectManifest'
      workboxOptions: {}, // only for GenerateSW
      manifest: {
        name: 'BalanceCloud: Balance Your Checkbook',
        short_name: 'BalanceCloud',
        description: 'The BalanceCloud front-end app. While BalanceCloud is a simple ledger for your multiple accounts, it has support for many platforms, including iOS and Android.',
        display: 'standalone',
        orientation: 'natural',
        background_color: '#0a7f01',
        theme_color: '#0a7f01',
        start_url: 'https://app.balancecloud.app',
        prefer_related_applications: false,
        icons: [
          {
            src: 'appicons/icon-128x128.png',
            sizes: '128x128',
            type: 'image/png'
          },
          {
            src: 'appicons/icon-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'appicons/icon-256x256.png',
            sizes: '256x256',
            type: 'image/png'
          },
          {
            src: 'appicons/icon-384x384.png',
            sizes: '384x384',
            type: 'image/png'
          },
          {
            src: 'appicons/icon-512x512.png',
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
      backButtonExit: '*' /* [
        '/',
        '/signin',
        '/app/accounts'
      ] */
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

      extendWebpack(/* cfg */) {
        // do something with Electron main process Webpack cfg
        // chainWebpack also available besides this extendWebpack
      }
    }
  };
};
