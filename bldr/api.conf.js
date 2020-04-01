module.exports = {
  API_HOST: process.env.MODE == 'local' ? 'http://balance.test' : 'https://balanceyourcheckbookapp.com',
  API_URL: '/api/v1',
  CLIENT_ID: process.env.MODE == 'local' ? 2 : 1,
  CLIENT_SECRET: process.env.MODE == 'local' ? "MkVifTbHKzsEvzBRewyy22zceOTx8HxEMUJIRD4a" : "O16IMaqqpjstcSksFXjqyZTSf4SuIp9rbz9uO5Zo"
}
