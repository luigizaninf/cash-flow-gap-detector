const byId = id => document.getElementById(id);
const formatMoney = cents => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100);
let savedSettings = null, transactions = [], editingId = null, busy = false;
function feedback(text, error = false) {
  byId('message').textContent = text;
  byId('message').classList.toggle('error',error);
}
async function api(path,options = {}) {
  const headers = {};
  if (options.body !== undefined) {headers['Content-Type']='application/json';options={...options,body:JSON.stringify(options.body)};}
  let response;
  try {response = await fetch('/api'+path,{...options,headers,credentials:'same-origin'});}
  catch {throw new Error('Cannot connect to the server. Start it with npm start. Your form inputs are preserved. Inspect saved records before retrying an uncertain save.');}
  if (response.status === 204) return null;
  let data;
  try {data = await response.json();} catch {throw new Error('Could not read the server response. Refresh saved data before retrying a save.');}
  if (!response.ok) throw new Error(data.error || 'Request failed.');
  return data;
}
function setBusy(value) {
  busy = value;
  document.querySelectorAll('button').forEach(button => {button.disabled=value;});
  byId('message').setAttribute('aria-busy',String(value));
}
async function runAction(action, success) {
  if (busy) return;
  setBusy(true);feedback('Saving and refreshing records…');
  try {await action();await loadData(false);feedback(success);}
  catch (error) {feedback(error.message,true);}
  finally {setBusy(false);}
}
function renderTransactions() {
  const body = byId('transactions-body');body.textContent='';
  byId('record-count').textContent=transactions.length+' saved';
  byId('transactions-table').hidden=transactions.length===0;
  byId('empty-transactions').hidden=transactions.length>0;
  for (const tx of transactions) {
    const row=document.createElement('tr');
    for (const [index,value] of [tx.description,tx.scheduledDate,tx.type,formatMoney(tx.amountCents)].entries()) {
      const cell=document.createElement('td');cell.textContent=value;if(index===3)cell.className='number';row.append(cell);
    }
    const actions=document.createElement('td');
    const edit=document.createElement('button');edit.type='button';edit.className='secondary';edit.textContent='Edit';edit.disabled=busy;
    edit.addEventListener('click',()=>beginEdit(tx));
    const del=document.createElement('button');del.type='button';del.className='danger';del.textContent='Delete';del.disabled=busy;
    del.addEventListener('click',()=>runAction(async()=>{await api('/transactions/'+tx.id,{method:'DELETE'});if(editingId===tx.id)resetEdit();},'Transaction deleted. Forecast recalculated.'));
    actions.append(edit,del);row.append(actions);body.append(row);
  }
}
function renderForecast(data) {
  byId('daily-body').textContent='';
  byId('daily-wrap').hidden=!data;byId('empty-forecast').hidden=Boolean(data);
  for (const id of ['first-negative','lowest','funds','ending']) byId(id).classList.remove('negative');
  if (!data) {
    byId('period').textContent='Save a starting balance and date to begin.';
    for (const id of ['first-negative','lowest','funds','ending']) byId(id).textContent='—';
    byId('gap-warning').textContent='Set up a forecast below.';byId('gap-warning').className='notice';
    byId('forecast-note').textContent='Daily closing balances combine all income and expenses on the same date.';
    return;
  }
  const s=data.summary;
  byId('period').textContent=data.startDate+' through '+data.endDate+' · 30 daily closing balances';
  byId('first-negative').textContent=s.firstNegativeDate || 'None';
  byId('lowest').textContent=formatMoney(s.lowestBalanceCents);
  byId('funds').textContent=formatMoney(s.additionalFundsNeededCents);
  byId('ending').textContent=formatMoney(s.endingBalanceCents);
  if(s.lowestBalanceCents<0)byId('lowest').classList.add('negative');
  if(s.endingBalanceCents<0)byId('ending').classList.add('negative');
  byId('gap-warning').className='notice'+(s.firstNegativeDate?' warning':'');
  byId('gap-warning').textContent=s.firstNegativeDate ? 'Cash shortage: add '+formatMoney(s.additionalFundsNeededCents)+' to the starting balance to avoid negative daily closing balances.' : 'No cash shortage in this 30-day period.';
  byId('forecast-note').textContent=`${s.includedCount} transaction(s) included; ${s.excludedCount} outside the period. Income: ${formatMoney(s.totalIncomeCents)} · Expenses: ${formatMoney(s.totalExpenseCents)}.`;
  for(const day of data.days) {
    const row=document.createElement('tr');if(day.closingBalanceCents<0)row.className='shortage';
    for(const [index,value] of [day.date,formatMoney(day.incomeCents),formatMoney(day.expenseCents),formatMoney(day.closingBalanceCents),day.closingBalanceCents<0?'Shortage':'OK'].entries()) {
      const cell=document.createElement('td');cell.textContent=value;if(index>0&&index<4)cell.className='number';row.append(cell);
    }
    byId('daily-body').append(row);
  }
}
async function loadData(fillSettings = false) {
  // Fetch canonical saved records after every successful mutation.
  const [settings,txs]=await Promise.all([api('/settings'),api('/transactions')]);
  const forecast=settings?await api('/forecast'):null;
  savedSettings=settings;transactions=txs;
  if(fillSettings && settings) {
    byId('starting-balance').value=(settings.startingBalanceCents/100).toFixed(2);
    byId('start-date').value=settings.startDate;
  }
  renderTransactions();renderForecast(forecast);
}
function resetEdit() {
  editingId=null;byId('transaction-form').reset();
  byId('save-transaction').textContent='Add transaction';byId('cancel-edit').hidden=true;
  byId('transaction-heading').textContent='2. Schedule a transaction';
}
function beginEdit(tx) {
  editingId=tx.id;byId('description').value=tx.description;byId('scheduled-date').value=tx.scheduledDate;
  byId('type').value=tx.type;byId('amount').value=(tx.amountCents/100).toFixed(2);
  byId('save-transaction').textContent='Save changes';byId('cancel-edit').hidden=false;
  byId('transaction-heading').textContent='2. Edit transaction';byId('description').focus();
  feedback('Editing '+tx.description+'. Cancel returns to add mode without saving.');
}
byId('settings-form').addEventListener('submit',event=>{
  event.preventDefault();
  const startingBalance=byId('starting-balance').value.trim(),startDate=byId('start-date').value;
  if(!startingBalance||!startDate){feedback('Starting balance and start date are required.',true);return;}
  runAction(async()=>{await api('/settings',{method:'PUT',body:{startingBalance,startDate}});},'Forecast settings saved.');
});
byId('transaction-form').addEventListener('submit',event=>{
  event.preventDefault();
  const body={description:byId('description').value.trim(),scheduledDate:byId('scheduled-date').value,type:byId('type').value,amount:byId('amount').value.trim()};
  if(!body.description||!body.scheduledDate||!body.amount){feedback('Description, date and amount are required.',true);return;}
  runAction(async()=>{await api(editingId===null?'/transactions':'/transactions/'+editingId,{method:editingId===null?'POST':'PUT',body});resetEdit();},'Transaction saved. Forecast recalculated.');
});
byId('cancel-edit').addEventListener('click',()=>{resetEdit();feedback('Edit cancelled. No records changed.');});
byId('refresh').addEventListener('click',async()=>{
  if(busy)return;setBusy(true);feedback('Loading saved records…');
  try{await loadData(true);feedback('Saved data refreshed.');}catch(error){feedback(error.message,true);}finally{setBusy(false);}
});
(async()=>{setBusy(true);try{await loadData(true);feedback(savedSettings?'Saved forecast loaded.':'Ready. Save forecast settings, then add your scheduled transactions.');}catch(error){feedback(error.message,true);}finally{setBusy(false);}})();
