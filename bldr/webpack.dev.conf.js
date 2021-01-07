'use strict'

const webpack = require('webpack');
const path = require('path');
const colors = require('colors');
const merge = require('webpack-merge');

const { VueLoaderPlugin } = require('vue-loader');
const CopyWebpackPlugin = require('copy-webpack-plugin');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const ExtractTextPlugin = require('extract-text-webpack-plugin')
const OptimizeCSSPlugin = require('optimize-css-assets-webpack-plugin')
const FriendlyErrorsPlugin = require('friendly-errors-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');

const baseWebpackConfig = require ('./webpack.base.conf');
const config = require('./config');
const devServerConfig = require('./dev-server.conf');
const defaults = require('./defaults.conf');
const apidefaults = require('./api.conf');
const utils = require('./utils');

const devWebpackConfig = merge(baseWebpackConfig, {
  devtool: 'cheap-module-eval-source-map',
  devServer: devServerConfig,
  plugins: [
    // new webpack.ProvidePlugin({
    //   $: 'jquery',
    //   jQuery: 'jquery'
    // }),
    new MiniCssExtractPlugin(),
    new webpack.DefinePlugin({
      'process.env': merge({}, {
        MODE: `"${process.env.MODE}"`,
        NODE_ENV: `"${process.env.NODE_ENV}"`,
        PLATFORM: `"${process.env.PLATFORM}"`,
        API_HOST: `"${apidefaults.API_HOST}"`,
        API_URL: `"${apidefaults.API_URL}"`,
        CLIENT_ID: `"${apidefaults.CLIENT_ID}"`,
        CLIENT_SECRET: `"${apidefaults.CLIENT_SECRET}"`,
      })
    }),
    // new ExtractTextPlugin({
    //   filename: utils.assetsPath('static/css/[name].[contenthash].css'),
    //   allChunks: true,
    // }),
    new OptimizeCSSPlugin({
      cssProcessorOptions: config.build.productionSourceMap
        ? { safe: true, map: { inline: false } }
        : { safe: true }
    }),
    new webpack.HotModuleReplacementPlugin(),
    new webpack.NamedModulesPlugin(),
    new webpack.NoEmitOnErrorsPlugin(),
    new HtmlWebpackPlugin({
      filename: 'index.html',
      template: `./src/index.html`,
      title: 'BalanceCloud',
      scripts: process.env.PLATFORM == 'mobile' ? `<script src="cordova.js"></script>` : ``, // <script data-ad-client="ca-pub-0429292532295045" async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"></script>
      inject: true
    }),
    // new CopyWebpackPlugin([
    //   {
    //     from: path.resolve(__dirname, '../static'),
    //     to: 'static',
    //     ignore: ['.*']
    //   }
    // ]),
    new VueLoaderPlugin()
  ]
});

module.exports = new Promise(function(resolve, reject) {
  devWebpackConfig.plugins.push(new FriendlyErrorsPlugin({
    compilationSuccessInfo: {
      messages: [
        `Your application is now running`,
        `URL: http://${devWebpackConfig.devServer.host}:${devWebpackConfig.devServer.port}`,
        `MODE: ${defaults.MODE}`,
        `ENV: ${defaults.NODE_ENV}`,
        `PLATFORM: ${defaults.PLATFORM}`
      ]
    },
    onErrors: () => {
      const notifier = require('node-notifier')

      return (severity, errors) => {
        if (severity !== 'error') return

        const error = errors[0]
        const filename = error.file && error.file.split('!').pop()

        notifier.notify({
          title: packageConfig.name,
          message: severity + ': ' + error.name,
          subtitle: filename || ''
        })
      }
    }
  }));
  resolve(devWebpackConfig);
});
