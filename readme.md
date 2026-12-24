# BalanceCloud (balance-cloud)

The new BalanceCloud client app using Quasar!

## Requirements

- Node.js 22.22.2 or later, or 24.15 or later (production runs 24.24.0)

## Install the dependencies
```bash
npm ci
```

### Start the app in development mode (hot-code reloading, error reporting, etc.)
```bash
quasar dev
```

### Lint the files
Checks `.js` and `.vue` files.
```bash
npm run lint
```

### Run the unit tests
```bash
npm run test:unit:ci
```

### Build the app for production
```bash
quasar build
```

### Customize the configuration
See [Configuring quasar.conf.js](https://v1.quasar.dev/quasar-cli/quasar-conf-js).

### ?
Uhh, this was removed from quasar.extensions.json to get it to work today. idk.

  "@quasar/testing-unit-jest": {
    "babel": "babelrc",
    "options": [
      "scripts",
      "SFC",
      "wallabyjs",
      "majestic"
    ]
  },
