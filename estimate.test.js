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
