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

  const adPlatform = process.env.ADS == 'test' ? 'dev' : ctx.targetName
  
  // Android main is ca-app-pub-0429292532295045~3614871837
  // iOS main is ca-app-pub-0429292532295045~6279142744
  const ADMOB_IDS =
    adPlatform === 'dev' ? {
      android: {
        banner: "ca-app-pub-3940256099942544/6300978111",
        interstitial: "ca-app-pub-3940256099942544/1033173712",
        reward: "ca-app-pub-3940256099942544/5224354917"
      },
      ios: {
        banner: "ca-app-pub-3940256099942544/2934735716",
        interstitial: "ca-app-pub-3940256099942544/4411468910",
        reward: "ca-app-pub-3940256099942544/1712485313"
      },
    } :
    adPlatform === 'android' ? {
      android: {
        banner: 'ca-app-pub-0429292532295045/4496902183',
        interstitial: 'ca-app-pub-0429292532295045/5618412169',
        reward: 'ca-app-pub-0429292532295045/4508510473'
      }
    } :
    adPlatform === 'ios' ? {
      ios: {
        banner: 'ca-app-pub-0429292532295045/1594804037',
        interstitial: 'ca-app-pub-0429292532295045/7779926676',
        reward: 'ca-app-pub-0429292532295045/3673160709'
      }
    } : {}

  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyDuyj6yp6Tq5ng50P1VApogO_ZCNKC-yxQ",
    authDomain: "balance-your-checkbook.firebaseapp.com",
    databaseURL: "https://balance-your-checkbook.firebaseio.com",
    projectId: "balance-your-checkbook",
    storageBucket: "balance-your-checkbook.appspot.com",
    messagingSenderId: "650692486659",
    appId: "1:650692486659:web:98aa60a31ba09d59371036"
  }
  
  console.log(`\nAPI Base URL: ${API_HOST}\nClient Secret: ${CLIENT_SECRET}\n`)
  console.log(`AdMob Ids:`, ADMOB_IDS)
  console.log(`Firebase Config:`,FIREBASE_CONFIG)
  
  return {
    supportTS: false,
    // https://v1.quasar.dev/quasar-cli/prefetch-feature
    // preFetch: true,
    boot: [
      'bootstrap',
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
      'material-icons',
    ],
    build: {
      vueRouterMode: 'hash',

      env: {
        API_HOST,
        API_URL: '/api/v1',
        CLIENT_SECRET,
        CLIENT_ID: 1,
        ADMOB_IDS,
        FIREBASE_CONFIG
      },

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
      config: {
        loadingBar: {
          color: 'primary',
          position: 'bottom',
          size: '5px'
        }
      },
      importStrategy: 'auto',
      plugins: [
        'Dialog',
        'Notify',
        'LoadingBar',
        'LocalStorage',
        'SessionStorage',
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
        name: `BalanceCloud: Balance Your Checkbook`,
        short_name: `BalanceCloud`,
        description: `The BalanceCloud front-end app. While BalanceCloud is a simple ledger for your multiple accounts, it has support for many platforms, including iOS and Android.`,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#ffffff',
        theme_color: '#027be3',
        icons: [
          {
            src: 'resources/ios/icon/icon-20.png',
            sizes: '20x20',
            type: 'image/png'
          },
          {
            src: 'resources/ios/icon/icon-60@2.png',
            sizes: '120x120',
            type: 'image/png'
          },
          {
            src: 'resources/ios/icon/icon-76@2.png',
            sizes: '152x152',
            type: 'image/png'
          },
          {
            src: 'resources/ios/icon/icon-83.5@2.png',
            sizes: '167x167',
            type: 'image/png'
          },
          {
            src: 'resources/ios/icon/icon-86@2.png',
            sizes: '172x172',
            type: 'image/png'
          },
          {
            src: 'resources/ios/icon/icon-60@3.png',
            sizes: '180x180',
            type: 'image/png'
          },
          {
            src: 'resources/android/icon/drawable-xxxhdpi-icon.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'resources/BalanceCloud Icon@0.5x.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: 'resources/ios/icon/icon-1024.png',
            sizes: '1024x1024',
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
      backButtonExit: '*', /*[
        '/',
        '/signin',
        '/app/accounts'
      ]*/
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
