const fs = require('fs');
const data = fs.readFileSync('./transactions-setup.json');
const transactions = JSON.parse(data);
const { accountId } = transactions;
const pad = (num, size) =>{
  num = num.toString();
  while (num.length < size) num = "0" + num;
  return num;
}
const monthly = transactions.transactions.map((tr) => {
  const { name, amount, day } = tr;
  const today = new Date;
  delete tr.day;
  return {
    id: 0,
    accountId,
    name,
    transactionDate: `${today.getUTCFullYear()}-${pad(today.getUTCMonth() + 1, 2)}-${day}T12:00:00`,
    amount,
    type: 'withdrawal',
    cleared: false,

  }
});

fs.writeFileSync('./monthly.json', JSON.stringify(monthly));
console.log(monthly);