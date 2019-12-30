const defaults = require('./defaults.conf');
module.exports = {
  clientLogLevel: 'warning',
  historyApiFallback: {
    // rewrites: [
    //   { from: /.*/, to: '/index.html'}
    // ]
  },
  hot: true,
  contentBase: false,
  compress: true,
  host: defaults.HOST,
  port: defaults.PORT,
  open: false,
  overlay: {
    warnings: false,
    errors: true,
  },
  publicPath: '/',
  proxy: {},
  quiet: true,
  watchOptions: {
    poll: false,
  }
};
