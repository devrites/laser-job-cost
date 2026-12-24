// All inputs describe a single batch of identical parts. Currency is NPR.
'use strict';
function estimate(job) {
  const fields = ['pieces', 'kg', 'priceKg', 'setup', 'run', 'machine', 'labor',
    'power', 'energy', 'gas', 'extras', 'overhead', 'markup'];
  for (const key of fields) {
    if (!Number.isFinite(job[key]) || job[key] < 0 || job[key] > 1e9) {
      throw new RangeError('Check field ' + key);
    }
  }
  if (!Number.isInteger(job.pieces) || job.pieces < 1) throw new RangeError('Enter whole pieces');
  if (job.run <= 0) throw new RangeError('Enter a positive run time');
  const running = job.run / 60;
  const occupied = (job.setup + job.run) / 60;
  const costs = {
    material: job.kg * job.priceKg,
    machine: occupied * job.machine,
    labor: occupied * job.labor,
    electricity: running * job.power * job.energy,
    gas: running * job.gas,
    extras: job.extras
  };
  const direct = Object.values(costs).reduce((sum, item) => sum + item, 0);
  costs.overhead = direct * job.overhead / 100;
  const cost = direct + costs.overhead;
  const markup = cost * job.markup / 100;
  const total = cost + markup;
  if (total > Number.MAX_SAFE_INTEGER / 100) throw new RangeError('Total too large');
  return {costs, cost, markup, total, each: total / job.pieces};
}
if (typeof module !== 'undefined') module.exports = estimate;
