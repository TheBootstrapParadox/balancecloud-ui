module.exports = {
  API_HOST: process.env.MODE == 'local' ? 'https://balance.test' : 'https://balanceyourcheckbookapp.com',
  API_URL: '/api/v1',
  CLIENT_ID: process.env.MODE == 'local' ? 1 : 1,
  CLIENT_SECRET: process.env.MODE == 'local' ? "XXSJXO7qhyW9hTAKQl5J8CfiDNWruzHtJyX4SVkU" : "2bKBd5mgvKsotLPR6HVuKmW9RGbwgr4TfIAeqH64"
}
