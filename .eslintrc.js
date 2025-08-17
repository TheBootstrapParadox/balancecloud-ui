module.exports = {
  root: true,

  parserOptions: {
    parser: '@typescript-eslint/parser',
    ecmaVersion: 2021, // Allows for the parsing of modern ECMAScript features
    sourceType: 'module' // Allows for the use of imports
  },

  env: {
    browser: true,
    es2020: true,
    'vue/setup-compiler-macros': true
  },

  // Rules order is important, please avoid shuffling them
  extends: [
    // Base ESLint recommended rules
    // 'eslint:recommended',

    // TypeScript recommended rules
    'plugin:@typescript-eslint/recommended',

    // Uncomment any of the lines below to choose desired strictness,
    // but leave only one uncommented!
    // See https://eslint.vuejs.org/rules/#available-rules
    // 'plugin:vue/vue3-essential', // Priority A (Error Prevention)
    // 'plugin:vue/vue3-strongly-recommended', // Priority B (Improving Readability)
    'plugin:vue/vue3-recommended', // Priority C (Minimizing Arbitrary Choices and Cognitive Overhead)

    // https://github.com/prettier/eslint-config-prettier#installation
    // usage with Prettier, provided by 'eslint-config-prettier'.
    'prettier',

    // AirBNB style guide, just so I can mess everything up again!
    'airbnb-base',

    // Add Cypress-specific lint rules, globals and Cypress plugin
    // See https://github.com/cypress-io/eslint-plugin-cypress#rules
    'plugin:cypress/recommended',
  ],

  plugins: [
    '@stylistic',
    // https://eslint.vuejs.org/user-guide/#why-doesn-t-it-work-on-vue-file
    // required to lint *.vue files
    'vue'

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
    device: 'readonly'
  },

  rules: {
    // allow debugger during development only
    'no-debugger': process.env.NODE_ENV === 'production' ? 'error' : 'off',
    'prefer-promise-reject-errors': 'off',
    // add your custom rules here
    semi: ['warn', 'always'],
    indent: ['warn', 2, {
      SwitchCase: 1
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
    'max-len': ['warn', 160],
    'no-underscore-dangle': 'off',
    'func-names': ['warn', 'as-needed'],
    'no-param-reassign': 'off',
    'default-case': 'off',
    'comma-dangle': ['error', 'never'],
    'eol-last': 'off',
    'no-use-before-define': 'off',
    '@stylistic/object-curly-newline': ['warn'],

    'vue/script-setup-uses-vars': 'warn',
    '@typescript-eslint/no-unused-vars': 'error',
    '@typescript-eslint/no-var-requires': 'off',
    'func-call-spacing': 'off', // Fix for 'defineEmits'
    'no-spaced-func': 'off',
    'no-unused-vars': 'warn',
    'import/no-extraneous-dependencies': 'off'
  }
};
