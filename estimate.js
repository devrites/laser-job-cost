/* Offline price engine. Decimal inputs have up to eight fractional digits.
 * Amounts remain exact ratios until the price and tax are rounded for billing.
 * No network calls, exchange tables or external dependencies.
 */
'use strict';
const LaserCost = (() => {
  const SCALE = 100000000n;
  const LIMIT = 1000000000000;
  const currencyDigits = code => {
    if (!/^[A-Z]{3}$/.test(code)) throw new RangeError('Choose a currency.');
    return new Intl.NumberFormat('en', {style: 'currency', currency: code})
      .resolvedOptions().maximumFractionDigits;
  };
  function parse(input) {
    if (typeof input !== 'number' && typeof input !== 'string') throw new RangeError('Enter a number.');
    let s = String(input).trim();
    if (typeof input === 'number' && input > 0 && input < 1e-6 && +input.toFixed(8) === input) {
      s = input.toFixed(8);
    }
    if (!/^(?:\d+(?:\.\d{0,8})?|\.\d{1,8})$/.test(s) || Number(s) >= LIMIT || s.length > 28) {
      throw new RangeError('Use digits and a decimal point, up to 8 decimal places. Leave out commas.');
    }
    const [whole, fraction = ''] = s.split('.');
    return BigInt(whole || '0') * SCALE + BigInt(fraction.padEnd(8,'0'));
  }

  // The quantities below are nonnegative, including the halfway case.
  const round = (n, d) => (n + d / 2n) / d;
  function convert(value, rate) {
    const factor = parse(rate);
    if (!factor) throw new RangeError('The exchange rate must be above zero.');
    const amount = parse(value);
    const v = round(amount * factor, SCALE);
    if (amount && !v) throw new RangeError('A converted price is too small. Enter the new prices directly.');
    if (v >= BigInt(LIMIT) * SCALE) throw new RangeError('A converted price is too large.');
    return String(v / SCALE) + (v % SCALE ? '.' + String(v % SCALE).padStart(8,'0').replace(/0+$/, '') : '');
  }

  // Each line uses a common denominator for products of up to three inputs
  // and the minutes-to-hours division. Percentages add two more factors.
  const D = 60n * SCALE ** 3n;
  const P = 100n * SCALE;
  const product = (...values) => values.reduce((a,b) => a*b, 1n) * (D / SCALE ** BigInt(values.length));
  const sum = obj => Object.values(obj).reduce((a,b) => a+b, 0n);
  function calculate(job) {
    const get = name => parse(job[name]);
    const count = get('pieces');
    if (count % SCALE || !count || count > 1000000000n*SCALE) throw new RangeError('Enter 1 to 1,000,000,000 whole pieces.');
    const mode = job.mode || 'workshop';
    const pieces = count / SCALE;
    const lines = {};
    let overhead = 0n, markup = 0n;
    if (mode === 'workshop') {
      const setup = get('setup'), run = get('run');
      if (!run) throw new RangeError('Enter a cutting time above zero.');
      lines.machine = product(setup+run,get('machine')) / 60n;
      lines.labor = product(setup+run,get('labor')) / 60n;
      lines.electricity = product(run,get('power'),get('energy')) / 60n;
      lines.gas = product(run,get('gas')) / 60n;
      overhead = get('overhead');
      markup = get('markup');
    } else if (mode === 'piece') {
      lines.cutting = product(count,get('price'));
    } else if (mode === 'time') {
      const minutes = get('minutes');
      if (!minutes) throw new RangeError('Enter the total minutes for this job.');
      if (!['hour','minute'].includes(job.period)) throw new RangeError('Choose a time unit.');
      lines.cutting = product(minutes,get('rate')) / (job.period === 'hour' ? 60n : 1n);
    } else throw new RangeError('Choose a pricing method.');

    switch (job.material ?? 'weight') {
      case 'weight': lines.material = product(get('kg'),get('priceKg')); break;
      case 'total': lines.material = product(get('sheet')); break;
      case 'included': case 'customer': lines.material = 0n; break;
      default: throw new RangeError('Choose how to charge for the sheet.');
    }
    lines.extras = product(get('extras'));
    const direct = sum(lines);
    const cost = direct * (P+overhead);
    const price = cost * (P+markup);
    const denominator = D * P * P;
    const tax = parse(job.tax === undefined ? 0 : job.tax);
    if (tax > P) throw new RangeError('Use a tax rate from 0 to 100%.');
    const digits = currencyDigits(job.currency === undefined ? 'NPR' : job.currency);
    const unit = 10n ** BigInt(digits);
    const before = round(price * unit, denominator);
    const taxAmount = round(before * tax, P);
    const due = before + taxAmount;
    if (due > 1000000000000000n) throw new RangeError('This total is too large. Check the prices and quantity.');
    if (price && !before) throw new RangeError('This total is below the currency’s rounding limit. Check the price.');
    const money = minor => Number(minor) / Number(unit);
    const raw = (n,d) => {
      let a = n, b = d;
      while (b) [a,b] = [b,a % b];
      return Number(n / a) / Number(d / a);
    };
    const costs = {};
    for (const [key,v] of Object.entries(lines)) costs[key] = raw(v,D);
    costs.overhead = raw(direct * overhead,D*P);
    const base = {costs, cost:raw(cost,D*P), markup:raw(cost*markup,denominator),
      total:raw(price,denominator), each:raw(price,denominator*pieces)};
    // Round cumulative sums so displayed rows always add to the quoted subtotal.
    const rows = {};
    let cumulative = 0n, previous = 0n;
    function line(key, value) {
      cumulative += value;
      const next = round(cumulative * unit, denominator);
      rows[key] = money(next-previous);
      previous = next;
    }
    for (const [key,v] of Object.entries(lines)) line(key,v*P*P);
    line('overhead', direct*overhead*P);
    line('markup',cost*markup);
    return {base,rows,digits,subtotal:money(before),tax:money(taxAmount),total:money(due),
      average:money(round(due,pieces)),approximate:due%pieces !== 0n, cost:money(round(cost*unit,D*P))};
  }
  return {calculate,convert,parse,currencyDigits};
})();

// Keep the original workshop API available for integrations and regression tests.
function estimate(job) {
  for (const k of ['pieces','kg','priceKg','setup','run','machine','labor','power','energy','gas','extras','overhead','markup']) {
    if (!Number.isFinite(job[k]) || job[k]<0 || job[k]>1e9) throw new RangeError('Check field '+k);
  }
  return LaserCost.calculate({...job,mode:'workshop',material:'weight'}).base;
}
if (typeof module !== 'undefined') module.exports = Object.assign(estimate,LaserCost);
