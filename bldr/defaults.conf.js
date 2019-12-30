module.exports = {
  NODE_ENV: `"${process.env.NODE_ENV || 'production'}"`,
  HOST: `${process.env.HOST || 'localhost'}`,
  PORT: `${process.env.PORT || '8080'}`,
  PLATFORM: `"${process.env.PLATFORM || 'mobile'}"`,
  MODE: `"${process.env.MODE || 'prod'}"`,
}
