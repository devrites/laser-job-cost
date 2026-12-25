'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('./trial');
const {calculate}=require('./estimate');
const base={code:'CUT_01',kind:'before',machine:'2 kW',gas:'Air',metal:'SS 304',thickness:'3',currency:'NPR',qty:10,run:'18',setup:5,cost:900};
const measurement={cost:1000,run:20,setup:5,reason:'Unclear',checked:true};
const record=(patch={},actual={})=>{
  const plan=T.plan({...base,...patch});
  return {plan,actual:T.actual({...measurement,...actual},plan)};
};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' vs '+b);
const backup=slots=>T.validate({format:T.format,slots},['NPR','USD']);
test('empty ten-job trial has no accuracy claim',()=>{
  const list=T.empty();
  assert.equal(list.length,10);
  assert.deepEqual(T.summary(list).cost,{mae:null,bias:null});
  assert.match(T.report(list),/No measured comparisons yet/);
});
test('difference uses the recorded value as denominator and preserves direction',()=>{
  assert.deepEqual(T.diff(900,1000),{delta:-100,percent:-10});
  assert.deepEqual(T.diff(22,20),{delta:2,percent:10});
  assert.equal(T.diff(1,0).percent,null);assert.equal(T.diff(1,null),null);
});
test('actuals require a matching independent record',()=>{
  for(const x of [{checked:false},{cost:'',run:''},{cost:0},{run:0},{setup:-2},{reason:'Other'},{run:'unknown'},{cost:NaN}])
    assert.throws(()=>record({},x));
  const r=record({},{setup:0});assert.equal(r.actual.setup,0);
});
test('a plan rejects invalid counts, dimensions, times, codes and sample labels',()=>{
  for(const x of [{code:'=1+1'},{qty:1.2},{qty:0},{metal:''},{gas:''},{machine:''},{thickness:0},{setup:-1},{run:0},{cost:Infinity},{kind:'sample'}])
    assert.throws(()=>T.plan({...base,...x}));
});
test('small decimal times survive a backup without accepting invalid precision or currencies',()=>{
  const slots=T.empty();
  slots[0]=record({run:'0.00000005'},{setup:'0.00000001'});
  assert.deepEqual(backup(JSON.parse(JSON.stringify(slots))),slots);
  assert.throws(()=>record({run:1e-9}));
  assert.throws(()=>record({currency:['NPR']}));
});
test('money matches currency precision and calculations are per batch',()=>{
  assert.throws(()=>record({currency:'JPY',cost:'1.23'}));
  assert.throws(()=>record({currency:'NPR'},{cost:'1.234'}));
  assert.equal(record({currency:'KWD',cost:'1.234'}).plan.cost,1.234);
  const bill=calculate({mode:'workshop',currency:'NPR',pieces:10,machine:600,run:60,setup:30,
    labor:0,energy:0,power:0,gas:0,material:'customer',extras:0,overhead:0,markup:20,tax:10});
  assert.equal(bill.total,1188);
  assert.equal(T.summary([record({cost:bill.cost})]).cost.bias,-10);
});
test('unpaired and reconstructed data stay outside both measures',()=>{
  const r=T.summary([record({},{run:''}),record({kind:'review'}),record({},{cost:null}),{plan:T.plan(base),actual:null},null]);
  assert.equal(r.count,0);assert.equal(r.waiting,3);assert.equal(r.review,1);
  assert.equal(r.run.mae,null);
});
test('mean signed and absolute error are different and amounts in other currencies are never added',()=>{
  const s=T.summary([record(),record({cost:110,currency:'USD',run:24},{cost:100})]);
  near(s.cost.bias,0);near(s.cost.mae,10);near(s.run.bias,5);near(s.run.mae,15);
});
test('ten distinct batches give ten equally weighted comparisons',()=>{
  const items=T.empty().map((_,i)=>record({code:'T'+i,cost:900+i*10}));
  const s=T.summary(backup(items));assert.equal(s.count,10);
  near(s.cost.mae,5.5);near(s.cost.bias,-5.5);near(s.run.mae,10);
  assert.match(T.report(items),/Ten comparisons recorded/);
});
test('time comparison requires three paired jobs on a matching process',()=>{
  const items=[record(),record({metal:'ss 304'}),record({run:4},{run:10}),record({gas:'Oxygen'}),record({thickness:6}),record({machine:'Laser B'}),record({kind:'review'})];
  const groups=T.groups(items);assert.equal(groups.length,4);near(groups[0].factor,50/40);
  assert.ok(groups.slice(1).every(g=>g.factor===null));
});
test('invalid, malformed and duplicate backup records are rejected',()=>{
  const data=T.empty();data[0]=record();data[3]=record({code:'cut_01'});
  assert.throws(()=>backup(data),/already/);
  data[3]=null;
  assert.throws(()=>backup(data.slice(1)));
  assert.throws(()=>T.validate({format:'wrong',slots:data}));
  assert.throws(()=>T.validate({format:T.format,slots:data},['USD']));
  data[0].actual.checked=false;assert.throws(()=>backup(data));
});
test('private backup round trip preserves records, strips unrelated text and ignores stored summaries',()=>{
  const data=T.empty();data[0]=record();data[0].plan.client='Not for export';
  const copy=backup(JSON.parse(JSON.stringify(data)));
  assert.deepEqual(copy[0],record());
  assert.equal(copy.filter(Boolean).length,1);
});
test('anonymous summary contains statistics only',()=>{
  const s=T.report([record({code:'UNIQUE_7',machine:'Internal laser',metal:'Hidden alloy',cost:475.36})]);
  assert.doesNotMatch(s,/UNIQUE|Hidden|Internal laser|Air|475\.36|1000|NPR/);
  assert.match(s,/1 of 10/);
});
