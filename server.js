const express = require('express');
const path = require('node:path');
const {openDatabase} = require('./database');
const {validateSettings,validateTransaction,calculateForecast} = require('./finance');
function createApp(db) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({limit:'16kb',strict:false}));
  const settingsSelect = db.prepare('SELECT starting_balance_cents AS startingBalanceCents,start_date AS startDate FROM forecast_settings WHERE id=1');
  const txSelect = 'SELECT id,description,scheduled_date AS scheduledDate,amount_cents AS amountCents,type FROM transactions';
  const transactions = () => db.prepare(txSelect+' ORDER BY scheduled_date,id').all();
  const one = id => db.prepare(txSelect+' WHERE id=?').get(id);
  const parseId = raw => /^[1-9]\d*$/.test(raw) && Number.isSafeInteger(Number(raw)) ? Number(raw) : null;
  app.get('/api/health',(req,res) => res.json({ok:true}));
  app.get('/api/settings',(req,res) => res.json(settingsSelect.get() || null));
  app.put('/api/settings',(req,res) => {
    const result = validateSettings(req.body);
    if (result.error) return res.status(400).json({error:result.error});
    const v = result.value;
    db.prepare('INSERT INTO forecast_settings(id,starting_balance_cents,start_date) VALUES (1,?,?) ON CONFLICT(id) DO UPDATE SET starting_balance_cents=excluded.starting_balance_cents,start_date=excluded.start_date').run(v.startingBalanceCents,v.startDate);
    res.json(settingsSelect.get());
  });
  app.get('/api/transactions',(req,res) => res.json(transactions()));
  app.post('/api/transactions',(req,res) => {
    const result = validateTransaction(req.body);
    if (result.error) return res.status(400).json({error:result.error});
    const v = result.value;
    const inserted = db.prepare('INSERT INTO transactions(description,scheduled_date,amount_cents,type) VALUES (?,?,?,?)').run(v.description,v.scheduledDate,v.amountCents,v.type);
    res.status(201).json(one(inserted.lastInsertRowid));
  });
  app.put('/api/transactions/:id',(req,res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({error:'ID must be a positive integer.'});
    if (!one(id)) return res.status(404).json({error:'Transaction not found.'});
    const result = validateTransaction(req.body);
    if (result.error) return res.status(400).json({error:result.error});
    const v = result.value;
    db.prepare('UPDATE transactions SET description=?,scheduled_date=?,amount_cents=?,type=? WHERE id=?').run(v.description,v.scheduledDate,v.amountCents,v.type,id);
    res.json(one(id));
  });
  app.delete('/api/transactions/:id',(req,res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({error:'ID must be a positive integer.'});
    if (!db.prepare('DELETE FROM transactions WHERE id=?').run(id).changes) return res.status(404).json({error:'Transaction not found.'});
    res.status(204).end();
  });
  app.get('/api/forecast',(req,res) => {
    const settings = settingsSelect.get();
    if (!settings) return res.status(400).json({error:'Save forecast settings first.'});
    res.json(calculateForecast(settings,transactions()));
  });
  app.use('/api',(req,res) => res.status(404).json({error:'API route not found.'}));
  app.use(express.static(path.join(__dirname,'public')));
  app.use((error,req,res,next) => {
    if (error.type === 'entity.parse.failed') return res.status(400).json({error:'Invalid JSON.'});
    if (error.type === 'entity.too.large') return res.status(413).json({error:'Request too large.'});
    console.error('Request failed');
    res.status(500).json({error:'An unexpected server error occurred.'});
  });
  return app;
}
if (require.main === module) {
  const db = openDatabase();
  // Loopback binding: this unauthenticated classroom app is local-only.
  const port = Number(process.env.PORT) || 3000;
  const server = createApp(db).listen(port,'127.0.0.1',() => console.log(`Open http://localhost:${port}`));
  function stop() { server.close(() => {db.close();process.exit(0);}); }
  process.on('SIGINT',stop); process.on('SIGTERM',stop);
}
module.exports = {createApp};
