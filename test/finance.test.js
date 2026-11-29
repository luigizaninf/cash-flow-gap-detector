const test=require('node:test');
const assert=require('node:assert/strict');
const {parseMoney,validDate,validateSettings,validateTransaction,calculateForecast}=require('../finance');
const settings={startingBalanceCents:70000,startDate:'2026-11-01'};
const rent={description:'Rent',scheduledDate:'2026-11-01',amountCents:100000,type:'expense'};
const paycheck={description:'Paycheck',scheduledDate:'2026-11-03',amountCents:150000,type:'income'};
test('T2: independently specified proposal result: -300 then 1200',()=>{
 const f=calculateForecast(settings,[rent,paycheck]);
 assert.equal(f.days.length,30);assert.equal(f.days[0].closingBalanceCents,-30000);assert.equal(f.days[1].closingBalanceCents,-30000);
 assert.equal(f.days[2].closingBalanceCents,120000);assert.equal(f.days[29].date,'2026-11-30');
 assert.deepEqual(f.summary,{firstNegativeDate:'2026-11-01',lowestBalanceCents:-30000,additionalFundsNeededCents:30000,endingBalanceCents:120000,totalIncomeCents:150000,totalExpenseCents:100000,includedCount:2,excludedCount:0});
});
test('T4/T5: money parsing, bounds, types and no implicit rounding',()=>{
 assert.equal(parseMoney('0.01'),1);assert.equal(parseMoney('1000000.00'),100000000);assert.equal(parseMoney('-1000000.00',true),-100000000);
 assert.equal(parseMoney('0.29'),29);assert.equal(parseMoney('0'),0);
 for(const input of ['1.001','1000000.01','-1','Infinity','NaN','1e3','',1,true,null,[],{}]) assert.equal(parseMoney(input),null);
 assert.equal(validateTransaction({description:'X',scheduledDate:'2026-11-01',type:'expense',amount:'0'}).error!==undefined,true);
 assert.ok(validateSettings({startingBalance:'-1000000.01',startDate:'2026-11-01'}).error);
});
test('T4: body, description, date and type validation',()=>{
 const v={description:' Rent ',scheduledDate:'2026-11-01',amount:'1000',type:'expense'};
 assert.equal(validateTransaction(v).value.description,'Rent');assert.equal(v.description,' Rent ');
 for(const body of [null,[],true,'bad',{}])assert.ok(validateTransaction(body).error);
 for(const change of [{description:' '},{description:'x'.repeat(101)},{type:'transfer'},{scheduledDate:'2026-02-30'},{amount:'-1'}]) assert.ok(validateTransaction({...v,...change}).error);
 assert.ok(validateSettings({startingBalance:'700',startDate:'9999-12-31'}).error);
});
test('T7: UTC dates, leap years, 30-day endpoints and outside-period exclusion',()=>{
 assert.equal(validDate('2028-02-29'),true);assert.equal(validDate('2026-02-29'),false);
 const f=calculateForecast({startingBalanceCents:100,startDate:'2028-02-28'},[
  {scheduledDate:'2028-02-27',amountCents:999,type:'expense'},
  {scheduledDate:'2028-02-29',amountCents:1,type:'expense'},
  {scheduledDate:'2028-03-28',amountCents:2,type:'expense'},
  {scheduledDate:'2028-03-29',amountCents:999,type:'expense'}]);
 assert.equal(f.days[1].date,'2028-02-29');assert.equal(f.endDate,'2028-03-28');assert.equal(f.summary.endingBalanceCents,97);assert.equal(f.summary.excludedCount,2);
});
test('T6: empty schedule, negative starting balance and same-day netting',()=>{
 const empty=calculateForecast(settings,[]);assert.equal(empty.summary.endingBalanceCents,70000);assert.equal(empty.summary.firstNegativeDate,null);
 const negative=calculateForecast({...settings,startingBalanceCents:-1},[]);assert.equal(negative.summary.additionalFundsNeededCents,1);
 const sameDay=calculateForecast({startingBalanceCents:0,startDate:'2026-11-01'},[rent,{...paycheck,scheduledDate:'2026-11-01'}]);
 assert.equal(sameDay.summary.firstNegativeDate,null);assert.equal(sameDay.summary.lowestBalanceCents,50000);
});
