module.exports = {
  API_HOST: process.env.MODE == 'local' ? 'http://balance.test' : 'https://balanceyourcheckbookapp.com',
  API_URL: '/api/v1',
  CLIENT_ID: process.env.MODE == 'local' ? 4 : 1,
  CLIENT_SECRET: process.env.MODE == 'local' ? "Ft1iFhrK111Ghz0HLHg61LjW7wU3UCYZNwdjRDIS" : "O16IMaqqpjstcSksFXjqyZTSf4SuIp9rbz9uO5Zo"
}
