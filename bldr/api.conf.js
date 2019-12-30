module.exports = {
  API_HOST: process.env.MODE == 'local' ? 'http://balance.local.com' : 'https://balancemycheckbookapp.com',
  API_URL: '/api/v1',
}
