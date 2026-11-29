const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');const os=require('node:os');const path=require('node:path');
const {openDatabase}=require('../database');const {createApp}=require('../server');
test('T1–T8: real HTTP API, file-backed SQLite, CRUD, invalid data and reopen',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cashflow-test-'));const file=path.join(dir,'test.db');
 let db=openDatabase(file);let server;
 async function start(){server=createApp(db).listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));}
 async function stop(){await new Promise(r=>server.close(r));}
 async function request(method,url,body,expected){const res=await fetch('http://127.0.0.1:'+server.address().port+'/api'+url,{method,headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});assert.equal(res.status,expected,method+' '+url);return res.status===204?null:res.json();}
 try{
 await start();
 assert.deepEqual(await request('GET','/transactions',undefined,200),[]);
 assert.equal(await request('GET','/settings',undefined,200),null);
 await request('GET','/forecast',undefined,400);
 await request('PUT','/settings',{startingBalance:'700.00',startDate:'2026-11-01'},200);
 const rent=await request('POST','/transactions',{description:'Rent',scheduledDate:'2026-11-01',amount:'1000',type:'expense'},201);
 await request('POST','/transactions',{description:'Paycheck',scheduledDate:'2026-11-03',amount:'1500',type:'income'},201);
 let f=await request('GET','/forecast',undefined,200);assert.equal(f.summary.endingBalanceCents,120000);assert.equal(f.summary.additionalFundsNeededCents,30000);
 await request('PUT','/transactions/'+rent.id,{description:'Rent',scheduledDate:'2026-11-01',amount:'900',type:'expense'},200);
 assert.equal((await request('GET','/forecast',undefined,200)).summary.endingBalanceCents,130000);
 await request('PUT','/transactions/'+rent.id,{description:'Rent',scheduledDate:'2026-11-01',amount:'1000',type:'expense'},200);
 const small=await request('POST','/transactions',{description:'Boundary',scheduledDate:'2026-11-02',amount:'0.01',type:'expense'},201);
 assert.equal((await request('GET','/forecast',undefined,200)).summary.endingBalanceCents,119999);
 await request('DELETE','/transactions/'+small.id,undefined,204);
 for(const body of [{description:'',scheduledDate:'2026-11-01',amount:'1',type:'expense'},{description:'Invalid',scheduledDate:'2026-11-01',amount:'1.001',type:'expense'},null,[],true]) await request('POST','/transactions',body,400);
 await request('PUT','/settings',{startingBalance:'700.001',startDate:'2026-11-01'},400);
 await request('PUT','/transactions/999999',{description:'Missing',scheduledDate:'2026-11-01',amount:'1',type:'expense'},404);
 await request('DELETE','/transactions/999999',undefined,404);await request('DELETE','/transactions/1.5',undefined,400);
 await request('GET','/missing',undefined,404);
 const malformed=await fetch('http://127.0.0.1:'+server.address().port+'/api/transactions',{method:'POST',headers:{'Content-Type':'application/json'},body:'{broken'});assert.equal(malformed.status,400);assert.ok((await malformed.json()).error);
 assert.equal((await request('GET','/transactions',undefined,200)).length,2);
 f=await request('GET','/forecast',undefined,200);
 await stop();db.close();db=openDatabase(file);await start();
 assert.deepEqual(await request('GET','/forecast',undefined,200),f);
 assert.equal((await request('GET','/transactions',undefined,200)).length,2);
 }finally{if(server?.listening)await stop();db.close();fs.rmSync(dir,{recursive:true,force:true});}
});
