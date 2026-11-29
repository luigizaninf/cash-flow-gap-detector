// Monetary inputs are USD decimal strings; parse directly to integer cents.
function parseMoney(value, allowNegative = false) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  const pattern = allowNegative ? /^-?\d+(?:\.\d{1,2})?$/ : /^\d+(?:\.\d{1,2})?$/;
  if (!pattern.test(text) || text.length > 20) return null;
  const negative = text.startsWith('-');
  const [whole, fraction = ''] = (negative ? text.slice(1) : text).split('.');
  const cents = (Number(whole) * 100 + Number(fraction.padEnd(2, '0'))) * (negative ? -1 : 1);
  if (!Number.isSafeInteger(cents) || Math.abs(cents) > 100000000) return null;
  return cents === 0 ? 0 : cents;
}
function validDate(value) {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00.000Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
function addDays(value, days) {
  const date = new Date(value + 'T00:00:00.000Z');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
function objectBody(body) { return body && typeof body === 'object' && !Array.isArray(body); }
function validateSettings(body) {
  if (!objectBody(body)) return {error:'Settings must be an object.'};
  const startingBalanceCents = parseMoney(body.startingBalance, true);
  if (startingBalanceCents === null) return {error:'Starting balance must be between -$1,000,000 and $1,000,000, with at most two decimal places.'};
  if (!validDate(body.startDate) || !validDate(addDays(body.startDate, 29))) return {error:'Choose a real start date (year 1000–9999) with room for 30 days.'};
  return {value:{startingBalanceCents, startDate:body.startDate}};
}
function validateTransaction(body) {
  if (!objectBody(body)) return {error:'Transaction must be an object.'};
  if (typeof body.description !== 'string' || body.description.trim().length < 1 || body.description.trim().length > 100) return {error:'Description must contain 1–100 characters.'};
  if (!validDate(body.scheduledDate)) return {error:'Enter a real transaction date in YYYY-MM-DD format (year 1000–9999).'};
  if (!['income','expense'].includes(body.type)) return {error:'Type must be income or expense.'};
  const amountCents = parseMoney(body.amount);
  if (amountCents === null || amountCents < 1) return {error:'Amount must be $0.01–$1,000,000, with at most two decimal places.'};
  return {value:{description:body.description.trim(), scheduledDate:body.scheduledDate, amountCents, type:body.type}};
}
function calculateForecast(settings, transactions) {
  const endDate = addDays(settings.startDate, 29);
  const daily = new Map();
  let includedCount = 0;
  for (const tx of transactions) {
    if (tx.scheduledDate < settings.startDate || tx.scheduledDate > endDate) continue;
    includedCount++;
    const row = daily.get(tx.scheduledDate) || {incomeCents:0, expenseCents:0};
    row[tx.type === 'income' ? 'incomeCents' : 'expenseCents'] += tx.amountCents;
    daily.set(tx.scheduledDate, row);
  }
  let balance = settings.startingBalanceCents;
  let lowestBalanceCents = Infinity;
  let firstNegativeDate = null;
  let totalIncomeCents = 0, totalExpenseCents = 0;
  const days = [];
  for (let i = 0; i < 30; i++) {
    const date = addDays(settings.startDate, i);
    const amounts = daily.get(date) || {incomeCents:0,expenseCents:0};
    balance += amounts.incomeCents - amounts.expenseCents;
    if (![balance,amounts.incomeCents,amounts.expenseCents].every(Number.isSafeInteger)) throw new Error('Forecast exceeds safe integer range');
    totalIncomeCents += amounts.incomeCents; totalExpenseCents += amounts.expenseCents;
    if (balance < lowestBalanceCents) lowestBalanceCents = balance;
    if (balance < 0 && firstNegativeDate === null) firstNegativeDate = date;
    days.push({date,...amounts,closingBalanceCents:balance});
  }
  return {startDate:settings.startDate,endDate,days,summary:{firstNegativeDate,lowestBalanceCents,
    additionalFundsNeededCents:Math.max(0,-lowestBalanceCents),endingBalanceCents:balance,
    totalIncomeCents,totalExpenseCents,includedCount,excludedCount:transactions.length-includedCount}};
}
module.exports = {parseMoney,validDate,addDays,validateSettings,validateTransaction,calculateForecast};
