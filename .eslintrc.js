module.exports = {
  // https://eslint.org/docs/user-guide/configuring#configuration-cascading-and-hierarchy
  // This option interrupts the configuration hierarchy at this file
  // Remove this if you have an higher level ESLint config file (it usually happens into a monorepos)
  root: true,

  parserOptions: {
    parser: '@babel/eslint-parser',
    sourceType: 'module' // Allows for the use of imports
  },

  env: {
    browser: true,
    es2020: true,
    // 'vue/setup-compiler-macros': true
  },

  // Rules order is important, please avoid shuffling them
  extends: [
    // Base ESLint recommended rules
    'eslint:recommended',

    // Uncomment any of the lines below to choose desired strictness,
    // but leave only one uncommented!
    // See https://eslint.vuejs.org/rules/#available-rules
    'plugin:vue/essential', // Priority A: Essential (Error Prevention)
    'plugin:vue/strongly-recommended', // Priority B: Strongly Recommended (Improving Readability)
    'plugin:vue/recommended', // Priority C: Recommended (Minimizing Arbitrary Choices and Cognitive Overhead)

    // https://github.com/prettier/eslint-config-prettier#installation
    // usage with Prettier, provided by 'eslint-config-prettier'.
    'prettier',

    // AirBNB style guide, just so I can mess everything up again!
    'airbnb-base'
  ],

  plugins: [
    // https://eslint.vuejs.org/user-guide/#why-doesn-t-it-work-on-vue-file
    // required to lint *.vue files
    'vue',

    // https://github.com/typescript-eslint/typescript-eslint/issues/389#issuecomment-509292674
    // Prettier has not been included as plugin to avoid performance impact
    // add it as an extension for your IDE
  ],

  globals: {
    StatusBar: 'readonly',
    __statics: 'readonly',
    ga: 'readonly', // Google Analytics
    cordova: 'readonly',
    process: 'readonly',
    chrome: 'readonly',
    admob: 'readonly',
    device: 'readonly',
    currencySymbol: 'writeable'
  },

  rules: {
    // allow debugger during development only
    'no-debugger': process.env.NODE_ENV === 'production' ? 'error' : 'off',
    'prefer-promise-reject-errors': 'off',
    // add your custom rules here
    'semi': ['warn', 'always'],
    'indent': ['warn', 2, {
      'SwitchCase': 1
    }],
    'no-plusplus': 'off',
    'import/no-unresolved': 'off',
    'no-console': [
      'warn',
      {
        allow: [
          'warn',
          'error',
          'debug'
        ]
      }
    ],
    'no-underscore-dangle': 'off',
    'func-names': ['warn', 'as-needed'],
    'no-param-reassign': 'off',
    'default-case': 'off',
    'comma-dangle': ['error', 'never'],
    'eol-last': 'off'
  }
}
