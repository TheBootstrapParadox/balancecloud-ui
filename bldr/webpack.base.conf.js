'use strict'
const path = require('path')
const utils = require('./utils')
const config = require('./config')
const defaults = require('./defaults.conf')
const vueLoaderConfig = require('./vue-loader.conf')
const MiniCssExtractPlugin = require('mini-css-extract-plugin')
const fs = require('fs')

const aliasResolutions = {
  'vue$': 'vue/dist/vue.esm.js',
  // '@shared': resolve('src'),
  // '@platform': resolve(`src/${defaults.platform}`),
  '@': resolve('src'),
}

function resolve (dir) {
  return path.join(__dirname, '..', dir)
}

module.exports = {
  context: path.resolve(__dirname, '../'),
  entry: {
    app: './src/main.js'
  },
  output: {
    path: config.build.assetsRoot,
    filename: '[name].js',
    publicPath: process.env.NODE_ENV === 'production'
      ? config.build.assetsPublicPath
      : config.dev.assetsPublicPath
  },
  resolve: {
    extensions: ['.js', '.vue', '.json'],
    alias: aliasResolutions
  },
  module: {
    rules: [
      {
        test: /\.s[a|c]ss$/,
        use: [
          'vue-style-loader',
          {
            loader: 'css-loader',
            options: { sourceMap: (!process.env.NODE_ENV === 'production'), importLoaders: 1 }
          },
          {
            loader: 'postcss-loader',
            options: { sourceMap: (!process.env.NODE_ENV === 'production')}
          },
          {
            loader: 'sass-loader',
            options: { sourceMap: (!process.env.NODE_ENV === 'production')}
          }
        ]
      },
      // {
      //   test: /\.(js|vue)$/,
      //   loader: 'eslint-loader',
      //   enforce: 'pre',
      //   include: [resolve('src'), resolve('test')],
      //   options: {
      //     formatter: require('eslint-friendly-formatter'),
      //     emitWarning: true
      //   }
      // },
      {
        test: /\.vue$/,
        loader: 'vue-loader',
        options: vueLoaderConfig
      },
      {
        test: /\.js$/,
        loader: 'babel-loader',
        include: [
          resolve('src'),
          resolve('test'),
          resolve('node_modules/webpack-dev-server/client')
        ]
      },
      // {
      //   test: /\.(vue|js)$/,
      //   use: [
      //     {
      //       loader: path.resolve(__dirname, 'loader.platform.js'),
      //       options: {
      //         platform: defaults.platform,
      //         aliasResolutions: aliasResolutions
      //       }
      //     }
      //   ]
      // },
      {
        test: /\.(png|jpe?g|gif|svg)(\?.*)?$/,
        loader: 'url-loader',
        options: {
          limit: 10000,
          name: utils.assetsPath('img/[name].[hash:7].[ext]')
        }
      },
      {
        test: /\.(mp4|webm|ogg|mp3|wav|flac|aac)(\?.*)?$/,
        loader: 'url-loader',
        options: {
          limit: 10000,
          name: utils.assetsPath('media/[name].[hash:7].[ext]')
        }
      },
      {
        test: /\.(woff2?|eot|ttf|otf)(\?.*)?$/,
        loader: 'url-loader'
      },
      {
        test: /\.css$/,
        use: [
          'vue-style-loader',
          MiniCssExtractPlugin.loader,
          {
            loader: 'css-loader',
            options: {
              url: (url,css) => {
                return url
              },
              modules: true,
              // importLoaders: 1
            }
          }
        ]
      },

      //  This fixes an issue with Font-Awesome icons not loading
      // {
      //   test: /\.(woff|woff2|eot|ttf|svg)(\?.*$|$)/,
      //   loader: 'url-loader',
      //   options: {
      //     limit: 10000,
      //     name: 'static/fonts/[name].[hash:7].[ext]'
      //   }
      // }
    ]
  },
  node: {
    // prevent webpack from injecting useless setImmediate polyfill because Vue
    // source contains it (although only uses it if it's native).
    setImmediate: false,
    // prevent webpack from injecting mocks to Node native modules
    // that does not make sense for the client
    dgram: 'empty',
    fs: 'empty',
    net: 'empty',
    tls: 'empty',
    child_process: 'empty'
  }
};
