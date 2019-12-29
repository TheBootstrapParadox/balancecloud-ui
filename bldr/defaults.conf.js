module.exports = {
  mode: process.env.MODE || 'development',
  host: process.env.HOST || 'localhost',
  port: process.env.PORT || '8080',
  platform: process.env.PLATFORM || 'mobile',
}
