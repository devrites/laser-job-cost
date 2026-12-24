const test = require('node:test');
const assert = require('node:assert/strict');
const estimate = require('./estimate');
const example = {pieces: 10, kg: 4, priceKg: 300, setup: 15, run: 30, machine: 800,
  labor: 200, power: 10, energy: 12, gas: 180, extras: 100, overhead: 10, markup: 20};
test('sample quote, including overhead before markup', () => {
  assert.deepEqual(estimate(example), {
    costs: {material:1200, machine:600, labor:150, electricity:60, gas:90, extras:100, overhead:220},
    cost:2420, markup:484, total:2904, each:290.4
  });
});
test('customer-supplied stock', () => {
  assert.equal(estimate({...example, kg:0}).total, 1320);
});
test('setup time changes machine and labor only among direct charges', () => {
  const {costs} = estimate({...example, setup:0});
  assert.deepEqual(costs, {material:1200, machine:400, labor:100, electricity:60,
    gas:90, extras:100, overhead:195});
});
test('batch values are distributed once, without early rounding', () => {
  assert.equal(estimate({...example, pieces:7}).each, 2904/7);
});
test('zero overhead and markup', () => {
  assert.equal(estimate({...example, overhead:0, markup:0}).total, 2200);
});
test('reject invalid, missing and non-finite fields', () => {
  for (const patch of [{run:0},{pieces:0},{pieces:0.5},{kg:-1},{gas:Infinity},
    {energy:NaN},{labor:undefined},{markup:'20'}]) {
    assert.throws(() => estimate({...example, ...patch}), RangeError);
  }
});

const {calculate, convert, currencyDigits} = estimate;
const simple = {mode:'piece',pieces:'5',price:'12.20',material:'included',extras:'0',tax:'0',currency:'USD'};
const timed = {...simple,mode:'time',minutes:'45',period:'hour',rate:'80'};
test('a price per piece does not multiply total material and extras',()=>{
  const result = calculate({...simple,material:'total',sheet:'4',extras:'5',tax:'10'});
  assert.equal(result.subtotal,70);
  assert.equal(result.tax,7);
  assert.equal(result.total,77);
  assert.equal(result.average,15.4);
});
test('customer sheet, included sheet and inactive inputs',()=>{
  for(const material of ['included','customer']) {
    const b=calculate({...simple,material,sheet:500,kg:200,priceKg:500,markup:100});
    assert.equal(b.total,61);
  }
});
test('job minutes use one time rate regardless of piece count',()=>{
  assert.equal(calculate(timed).total,60);
  assert.equal(calculate({...timed,period:'minute',rate:2,pieces:20}).total,90);
  assert.equal(calculate({...timed,minutes:90,rate:'0.67'}).total,1.01);
});
test('weight and price use the same unit for pounds or kilograms',()=>{
  for (const unit of ['lb','kg']) assert.equal(calculate({...simple,material:'weight',kg:3.75,priceKg:4,unit}).total,76);
});
test('currency precision and decimal half-up rounding',()=>{
  for (const [currency,digits,price,expected] of [['JPY',0,'3.5',4],['KWD',3,'1.2345',1.235],
      ['USD',2,'1.005',1.01],['INR',2,'0.105',0.11],['NPR',2,'0.005',0.01]]) {
    assert.equal(currencyDigits(currency),digits);
    assert.equal(calculate({...simple,price,pieces:1,currency}).total,expected);
  }
});
test('tax on rounded quote, averages are marked when rounded',()=>{
  const b=calculate({...simple,pieces:3,price:'0.33333333',tax:5.5});
  assert.equal(b.subtotal,1);assert.equal(b.tax,0.06);assert.equal(b.total,1.06);
  assert.equal(b.average,0.35);assert.equal(b.approximate,true);
});
test('manual conversion rounds to eight decimal places',()=>{
  assert.equal(convert('100','0.0075'),'0.75');
  assert.equal(convert('12.345','1.1'),'13.5795');
  assert.equal(convert('0.5','0.00000001'),'0.00000001');
  assert.equal(convert('0','8.36'),'0');
  for(const rate of ['0','-1','abc',null,'','2,3']) assert.throws(()=>convert(200,rate),RangeError);
  assert.throws(()=>convert('0.00000001','0.01'),RangeError);
  assert.throws(()=>convert('999999999999','2'),RangeError);
});
test('workshop overhead and markup precede tax',()=>{
  const b=calculate({...example,tax:13});
  assert.equal(b.cost,2420);assert.equal(b.subtotal,2904);assert.equal(b.total,3281.52);
});
test('invalid input, missing data and excessive totals fail closed',()=>{
  for(const change of [{mode:'a'},{pieces:'1.5'},{pieces:'0'},{pieces:'1e3'},{price:'1,005'},
    {price:'$8'},{price:undefined},{price:'0.000000001'},{tax:101},{tax:-10},{tax:null},
    {currency:'JPY0'},{material:'other'},{material:'weight',kg:1},{price:'0.00000001'},
    {pieces:1e9,price:1e9}]) assert.throws(()=>calculate({...simple,...change}),RangeError);
  for(const change of [{period:'day'},{minutes:'0'},{minutes:'-1'},{rate:''}])
    assert.throws(()=>calculate({...timed,...change}),RangeError);
});
test('displayed lines, tax and total reconcile across 300 fractional cases',()=>{
  for (const currency of ['JPY','USD','KWD']) {
    const scale = 10**currencyDigits(currency);
    for(let i=1;i<=100;i++) {
      const b=calculate({...example,run:i,setup:i/10,power:'3.7499',priceKg:'78.351',
        markup:'13.26',tax:'7.75',overhead:'9.87',currency});
      const minor = n=>Math.round(n*scale);
      assert.equal(Object.values(b.rows).reduce((a,n)=>a+minor(n),0)+minor(b.tax),minor(b.total));
      assert.equal(minor(b.cost)+minor(b.rows.markup),minor(b.subtotal));
    }
  }
});
