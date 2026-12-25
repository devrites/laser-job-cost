'use strict';

const byId = id => document.getElementById(id);
const form = byId('job');
const field = name => form.elements.namedItem(name);
const value = name => field(name).value.trim();
const show = (id, flag) => { byId(id).hidden = !flag; };
function node(tag,text,cls) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
const C = LaserCost;
const defaults = 'NPR INR USD EUR GBP AUD CAD JPY CNY AED SAR BDT PKR QAR KWD KRW SGD CHF NZD ZAR BRL MXN HKD MYR LKR THB IDR PHP VND NOK SEK DKK TRY PLN SEK KES NGN BHD OMR JOD'.split(' ');
const fallbackCodes = 'AED AFN ALL AMD AOA ARS AUD AWG AZN BAM BBD BDT BGN BHD BIF BMD BND BOB BRL BSD BTN BWP BYN BZD CAD CDF CHF CLP CNY COP CRC CUP CVE CZK DJF DKK DOP DZD EGP ERN ETB EUR FJD FKP GBP GEL GHS GIP GMD GNF GTQ GYD HKD HNL HTG HUF IDR ILS INR IQD IRR ISK JMD JOD JPY KES KGS KHR KMF KPW KRW KWD KYD KZT LAK LBP LKR LRD LSL LYD MAD MDL MGA MKD MMK MNT MOP MRU MUR MVR MWK MXN MYR MZN NAD NGN NIO NOK NPR NZD OMR PAB PEN PGK PHP PKR PLN PYG QAR RON RSD RUB RWF SAR SBD SCR SDG SEK SGD SHP SLE SOS SRD SSP STN SYP SZL THB TJS TMT TND TOP TRY TTD TWD TZS UAH UGX USD UYU UZS VES VND VUV WST XAF XCD XCG XOF XPF YER ZAR ZMW ZWG'.split(' ');
const currencyCodes = [...new Set([...defaults,...fallbackCodes])];
const names = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'],{type:'currency'}) : null;
const currencyName = code => names?.of(code) || code;
let currency = 'NPR', sample = false, conversion = '', current = null;
let formatter;
const money = n => formatter.format(n);
const touched = new Set();
const specs = {};
const labels = {machine:'Machine',labor:'Worker',electricity:'Electricity',gas:'Gas or air',
  material:'Sheet material',extras:'Other charges',overhead:'Shop expenses',markup:'Added profit',cutting:'Cutting'};

// Each numeric input has a visible unit and an associated error message.
function addField(parent, key, title, unit, options={}) {
  const id = key+'Input';
  const wrap = node('div',undefined,'field '+(options.wide?'wide ':'')+key+'Field');
  const label = node('label',title);
  label.htmlFor = id;
  const box = node('div',undefined,'box');
  const input = node('input');
  const suffix = node('span',unit);
  suffix.id = key+'Unit';
  const hint = node('small',options.hint || '','hint');
  hint.id = key+'Hint';
  hint.hidden = !options.hint;
  const error = node('small','','error');
  error.id = key+'Error';
  error.hidden = true;
  Object.assign(input,{name:key,id,type:'text',inputMode:'decimal',maxLength:28,
    placeholder:options.optional?'0':'Enter amount'});
  input.setAttribute('aria-describedby',[suffix.id,hint.id,error.id].join(' '));
  box.append(input,suffix);
  wrap.append(label,box,hint,error);
  byId(parent).append(wrap);
  specs[key]={...options,unit,title,wrap,label,hint,suffix};
}
addField('basics','price','Price for one piece','$',{positive:true});
addField('timed','rate','Price for one hour','$',{positive:true});
addField('timed','minutes','Total time for all pieces','min',{positive:true,wide:true,hint:'For 1 hour and 15 minutes, enter 75. Ask the shop if you’re unsure.'});
addField('shopInputs','setup','Time to set up','min');
addField('shopInputs','run','Time to cut all pieces','min',{positive:true});
addField('shopInputs','machine','Machine cost per hour','$',{hint:'Include wear and maintenance.'});
addField('shopInputs','labor','Worker cost per hour','$',{hint:'Setup and cutting both count.'});
addField('shopInputs','power','Average power used','kW',{hint:'Use the measured power drawn while cutting, including accessories.'});
addField('shopInputs','energy','Electricity price per unit','$/kWh',{hint:'Use the rate from the electricity bill.'});
addField('shopInputs','gas','Gas or air per cutting hour','$',{hint:'Count compressor power only once.'});
addField('shopInputs','overhead','Shop expenses','%',{hint:'Added to all costs, including material.'});
addField('shopInputs','markup','Profit added to cost','%',{hint:'For 20 on every 100 of cost, enter 20.',wide:true});
addField('sheetPrice','sheet','Sheet price for all pieces','$',{wide:true,positive:true});
addField('weightPrice','kg','Weight for all pieces','kg',{positive:true,hint:'Include the waste charged to this job.'});
addField('weightPrice','priceKg','Price per kilogram','$',{positive:true});
addField('extraInputs','extras','Extra cost for the whole job','$',{optional:true,hint:'For example, delivery or finishing.'});
addField('extraInputs','tax','Tax to add','%',{optional:true});
initDrawing();
const prices = Object.keys(specs).filter(k=>specs[k].unit.startsWith('$'));
const shopKeys = ['setup','run','machine','labor','power','energy','gas','overhead','markup'];
const methods = {piece:['price'],time:['rate','minutes'],workshop:shopKeys};
const materialKeys = {included:[],customer:[],weight:['kg','priceKg'],total:['sheet']};
const stockText = {included:'Sheet included',customer:'Customer supplies sheet',total:'Sheet charged separately',weight:'Sheet charged by weight'};
const unitText = {kg:'kilogram',lb:'pound'};
const methodLabel = {piece:'By piece',time:'By time',workshop:'Workshop costs'};

function setCurrency(code) {
  currency = code;
  formatter = new Intl.NumberFormat('en-US',{style:'currency',currency,currencyDisplay:'code'});
  byId('currencyLabel').textContent = code+' · '+currencyName(code);
  byId('currency').setAttribute('aria-label','Change currency, '+byId('currencyLabel').textContent);
  byId('code').textContent=currency;
  for (const k of prices) specs[k].suffix.textContent=specs[k].unit.replace('$',currency);
}

function layout() {
  const mode = value('mode'), material = value('material');
  specs.price.wrap.hidden = mode !== 'piece';
  show('timed',mode==='time');
  byId('basics').classList.toggle('single',mode!=='piece');
  show('workshop',workshopMode());
  show('sheetPrice',material==='total');
  show('weightPrice',material==='weight');
  specs.kg.suffix.textContent=value('unit');
  specs.priceKg.label.textContent='Price per '+unitText[value('unit')];
  specs.rate.label.textContent='Price for one '+value('period');
  byId('optionTag').textContent = check('tax')||check('extras')?'Check values':Number(value('tax'))||Number(value('extras'))?'Added':'Optional';
  byId('minus').disabled=Number(value('pieces'))<=1;
  byId('add').disabled=Number(value('pieces'))>=1e9;
  show('internal',workshopMode());
  show('example',sample);
  show('fxNote',!!conversion);
  byId('fxNote').textContent=conversion;
}

function check(k) {
  const v = value(k);
  if (k==='pieces') return /^\d+$/.test(v) && +v>=1 && +v<=1e9 ? '' : 'Enter a whole number from 1 to 1,000,000,000.';
  const {optional,positive} = specs[k];
  if (!v) return optional?'':positive?'Enter a number above zero.':'Enter an amount. Use 0 if there is no charge.';
  try { C.parse(v); } catch {
    if (v.includes(',')) return 'Remove commas. Use a dot for decimals, like 12.50.';
    return 'Use 0 or more, up to 12 digits before the dot and 8 after it.';
  }
  if (positive && +v===0) return 'Enter a number above zero.';
  if (k==='tax' && +v>100) return 'Enter a tax rate between 0 and 100.';
  return '';
}

function readJob() {
  const job={mode:value('mode'),material:value('material'),currency,period:value('period'),unit:value('unit'),title:value('title')};
  if(drawingMode()) job.mode='workshop';
  const active=['pieces',...methods[job.mode],...materialKeys[job.material],'extras','tax'];
  let first = '';
  for (const k of ['pieces',...Object.keys(specs)]) {
    if (drawingKeys.includes(k)) continue;
    const msg=active.includes(k)?check(k):'';
    const visible=!!msg && (touched.has(k)||!!value(k));
    const warning=byId(k+'Error');
    warning.hidden=!visible;
    field(k).setAttribute('aria-invalid',String(visible));
    warning.textContent=visible?msg:'';
    if (msg && !first) first=k;
    if (active.includes(k)) job[k]=value(k)||'0';
  }
  if (first) {
    const label=first==='pieces'?'How many pieces?':specs[first].label.textContent;
    const problem=!!value(first)||touched.has(first);
    return {problem,error:problem?label+' — '+check(first):'Enter “'+label+'” to see your total.'};
  }
  try {
    const bill=C.calculate(job);
    if (!bill.total) return {problem:true,error:'Enter at least one cost above zero to make an estimate.'};
    return {job,bill};
  } catch(e) {return {problem:true,error:e.message};}
}

function row(parent,label,amount,cls='') {
  const line = node('div',undefined,'row '+cls);
  line.append(node('span',label),node('strong',amount));
  parent.append(line);
}
function breakdown(parent,job,bill) {
  for (const [key,n] of Object.entries(bill.rows)) {
    if (key==='markup' && job.mode==='workshop') row(parent,'Your cost',money(bill.cost),'sub');
    if (key==='material' && ['included','customer'].includes(job.material)) {
      row(parent,stockText[job.material],money(0));
      continue;
    }
    if (!n && !['material','cutting'].includes(key)) continue;
    let label = labels[key];
    if (key==='cutting') label=job.mode==='piece'?job.pieces+' × '+job.price:job.minutes+' min × '+job.rate+' / '+job.period;
    if (key==='material' && job.material==='weight') label=(drawingMode()&&field('kg').readOnly?fmt(+job.kg,4):job.kg)+' '+job.unit+' × '+job.priceKg;
    if (['machine','labor'].includes(key)) label+=' · '+fmt(+job.setup + +job.run,drawingMode()?3:8)+' min';
    if (['markup','overhead'].includes(key)) label+=' ('+job[key]+'%)';
    row(parent,label,money(n));
  }
  if (+job.tax) {
    row(parent,'Before tax',money(bill.subtotal),'sub');
    row(parent,'Tax ('+job.tax+'%)',money(bill.tax));
  }
  row(parent,'Total',money(bill.total),'final');
}

function render() {
  layout();
  const drawMsg=drawingLayout();
  const result=readJob();
  if(drawMsg) {result.error=drawMsg;result.problem=!!byId('drawError').textContent;delete result.bill;}
  current = result.bill?result:null;
  show('trialEstimate',!!current&&!sample&&current.job.mode==='workshop');
  byId('lines').replaceChildren();
  byId('feedback').textContent='';
  byId('paper').replaceChildren();
  byId('empty').textContent=result.error||'';
  byId('empty').classList.toggle('problem',!!result.problem);
  byId('amountLabel').textContent=sample?'Example total':'Estimated total';
  for (const id of ['copy','print','internal','save','excel']) byId(id).disabled=!current;
  byId('total').textContent=current?money(result.bill.total):'—';
  byId('total').closest('.hero').classList.toggle('long',byId('total').textContent.length>12);
  byId('mobileTotal').textContent=byId('total').textContent;
  show('jump',!!current&&!summaryVisible);
  byId('jump').firstChild.textContent=sample?'Example ↓':'View total ↓';
  byId('average').textContent='';
  byId('summaryNote').textContent='';
  if (!current) return;
  const {job,bill}=current;
  const avg=(bill.approximate?'≈ ':'')+money(bill.average)+' per piece';
  byId('average').textContent=+job.pieces>1?avg:'1 piece';
  breakdown(byId('lines'),job,bill);
  byId('summaryNote').textContent=(+job.tax?'Tax included in total.':'No tax added.')+
    (bill.approximate?' The price per piece is rounded. Use the total for payment.':'');
  buildPaper(false);
}

// Copy and print are separate from the screen breakdown. Only the internal
// print action can add the workshop's costs and margin to the print document.
function customerRows(job,bill) {
  const entries=[['Pieces',job.pieces],['Material',stockText[job.material]]];
  if (drawingMode()) entries.push(['Sheet',value('metal')+' · '+value('thickness')+' mm']);
  if (+job.pieces>1) entries.push([bill.approximate?'Average per piece (rounded)':'Per piece',money(bill.average)]);
  if (+job.tax) entries.push(['Before tax',money(bill.subtotal)],['Tax ('+job.tax+'%)',money(bill.tax)]);
  entries.push(['Total',money(bill.total)]);
  return entries;
}
function note(job) {
  return (+job.tax?'Tax included in total.':'No tax added.')+' Estimate only. Confirm the job and price with the workshop.'+(conversion?' '+conversion:'');
}
function heading(internal) {
  return (sample?'EXAMPLE ONLY · ':'')+(internal?'Internal workshop costs':'Laser cutting estimate');
}
function buildPaper(internal) {
  const paper=byId('paper');
  paper.replaceChildren();
  if (!current) {paper.append(node('p','Finish the job details before printing.'));return;}
  const {job,bill}=current;
  const header=node('div',undefined,'brand'),company=node('div');
  if(value('company')) company.append(node('h2',value('company')));
  if(value('contact')) company.append(node('p',value('contact')));
  header.append(company);
  if(!byId('badge').hidden) {
    const logo=byId('badge').cloneNode();logo.removeAttribute('id');logo.className='brandLogo';header.append(logo);
  }
  if(value('company')||value('contact')||!byId('badge').hidden) paper.append(header);
  paper.append(node('h1',heading(internal)),node('p',new Date().toLocaleDateString('en-GB',{dateStyle:'long'})+'  •  '+currency));
  if(value('ref')) paper.append(node('p','Quote #'+value('ref')));
  if(value('client')) paper.append(node('p','Prepared for '+value('client')));
  if (job.title) paper.append(node('h2',job.title));
  if (internal) {
    paper.append(node('p',methodLabel[job.mode]+' · '+job.pieces+' pieces · '+stockText[job.material]));
    if(drawingMode()) row(paper,'Sheet',value('metal')+' · '+value('thickness')+' mm','internalLine');
    for(const [label,n] of drawingRows()) row(paper,label,typeof n==='number'?fmt(n,5):n,'internalLine');
    for (const k of [...shopKeys,...materialKeys[job.material],'extras','tax']) {
      row(paper,specs[k].label.textContent,job[k]+' '+specs[k].suffix.textContent,'internalLine');
    }
    paper.append(node('h2','Price breakdown'));
    breakdown(paper,job,bill);
  } else {
    for (const [label,n] of customerRows(job,bill)) row(paper,label,n,label==='Total'?'final':'');
  }
  if(value('message')) paper.append(node('p',value('message'),'customerNote'));
  paper.append(node('p',note(job),'printNote'));
}
let internalPrint=false;
function printEstimate(internal) {
  if (!current) return;
  internalPrint=internal;
  buildPaper(internal);
  try {window.print();} finally {internalPrint=false;buildPaper(false);}
}
window.addEventListener('beforeprint',()=>buildPaper(internalPrint));
byId('print').onclick=()=>printEstimate(false);
byId('internal').onclick=()=>printEstimate(true);
byId('copy').onclick=async()=>{
  if (!current) return;
  const {job,bill}=current;
  const text=[value('company'),value('contact'),heading(false),value('ref')?'Quote #'+value('ref'):'',value('client')?'Prepared for '+value('client'):'',job.title,...customerRows(job,bill).map(([l,n])=>l+' — '+n),value('message'),note(job)].filter(Boolean).join('\n');
  try {
    await navigator.clipboard.writeText(text);
    byId('feedback').textContent='Estimate copied. Paste it into a message.';
  } catch {
    const body=panel('Copy your estimate');
    const area=node('textarea');
    area.readOnly=true;
    area.value=text;
    area.setAttribute('aria-label','Customer estimate');
    body.append(node('p','Select the text and choose Copy.'),area);
    area.focus();area.select();
  }
};

const dialog=byId('dialog');
const closeDialog=()=>dialog.close();
byId('close').onclick=closeDialog;
function panel(title) {
  byId('dialogTitle').textContent=title;
  const body=byId('dialogBody');
  body.replaceChildren();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop=0;
  return body;
}
function button(label,action,cls='outline') {
  const btn=node('button',label,cls);
  btn.type='button';btn.onclick=action;
  return btn;
}
function choices(...buttons) {
  const group=node('div',undefined,'choices');
  group.append(...buttons);
  return group;
}
function confirmReplace(title,action,callback) {
  const hasJob=!!drawing.doc||!byId('badge').hidden||[...Object.keys(specs),'title','client','company','contact','message','ref'].some(k=>value(k)&&value(k)!==field(k).defaultValue)||value('pieces')!=='1';
  if (!hasJob) return callback();
  const body=panel(title);
  body.append(node('p','This will clear the current job. Save a copy first if you need it.'),
    choices(button('Keep my job',closeDialog),button(action,()=>{closeDialog();callback();},'primary')));
}
byId('help').onclick=()=>{
  const body=panel('How it works');
  const steps=node('ol');
  for (const msg of [
    'Choose your currency at the top. Use the same currency for every price.',
    'Choose By piece if you know the price of one part. For example, 5 pieces at 20 each cost 100.',
    'Choose By time if the shop charges by the hour or minute. Ask for the time for all pieces together. At 60 per hour, 30 minutes cost 30.',
    'Choose Workshop costs only if you know your machine and operating costs. Ask the operator for any missing values.',
    'Choose From a DXF drawing to measure one flat part. Check the preview, enter the speed from a similar job and choose your rates. Use Try a sample part for a walkthrough.',
    'Add the sheet price once. Skip it if the customer brings the sheet or the shop already included it.',
    'Add extra charges or tax only if needed. Check the total, then print or copy your estimate.',
    'Choose Workshop trial to compare your estimate with a completed job. Choose Practice with an example to try it first.'
  ]) steps.append(node('li',msg));
  body.append(steps,node('p','Use a dot for decimals. Enter 1250.50 without a thousands separator. Use Save job to keep a copy in this browser before closing or refreshing.'),button('Got it',closeDialog,'primary'));
};

function resetJob(example) {
  const mode=value('mode');
  drawing.requested++;
  clearDrawing();
  setBadge('');
  form.reset();
  for(const k of ['run','kg']) field(k).readOnly=false;
  field('unit').disabled=false;
  for(const id of ['layers','tuning','quoteDetails'])byId(id).open=false;
  field('mode').value=example?mode:'piece';
  sample=example;conversion='';touched.clear();
  byId('options').open=false;
  if (example) {
    const common={pieces:10,title:'Steel brackets, 3 mm',material:'total',sheet:450};
    const examples={
      piece:{price:120},time:{minutes:30,period:'hour',rate:2400},
      workshop:{material:'weight',kg:4,priceKg:300,setup:15,run:30,machine:800,labor:200,
        power:10,energy:12,gas:180,extras:100,overhead:10,markup:20}
    };
    examples.drawing={...examples.workshop,title:'Mounting plate · 120 × 80 mm',speed:2000,pierce:0.5,delay:2,edge:2};
    if(mode==='drawing') {
      loadDrawing(samplePart(),'Example mounting plate.dxf');
      byId('review').checked=true;
    }
    for (const [k,n] of Object.entries({...common,...examples[mode]})) field(k).value=String(n);
    byId('options').open=workshopMode();
  }
  render();
  window.scrollTo(0,0);
}
byId('demo').onclick=()=>confirmReplace('Load a made-up example?','Load example',()=>resetJob(true));
byId('reset').onclick=()=>confirmReplace('Start a new job?','Clear job',()=>resetJob(false));
byId('leaveSample').onclick=()=>resetJob(false);
form.onsubmit=e=>e.preventDefault();
form.addEventListener('input',e=>{
  const key=e.target.name;
  if(e.target.type==='file') return;
  touched.add(key);
  updateDrawing(key,e.target);
  if (key==='mode' && value('mode')==='workshop' && !touched.has('material') && !sample) field('material').value='weight';
  if (key==='mode' && !workshopMode() && !touched.has('material') && !sample && !value('kg') && !value('priceKg')) field('material').value='included';
  if (key==='period') {field('rate').value='';touched.delete('rate');}
  if (key==='unit') {
    for(const k of ['kg','priceKg']) {field(k).value='';touched.delete(k);}
  }
  render();
});
for (const [id,direction] of [['minus',-1],['add',1]]) {
  byId(id).onclick=()=>{
    if(drawingMode()&&byId('manualMass').checked)field('kg').value='';
    field('pieces').value=String(Math.min(1e9,Math.max(1,(Number.parseInt(value('pieces'),10)||0)+direction)));
    render();
  };
}

// Changing the currency resets or converts every money field, even hidden
// rates. Counts, weights, time, power and percentages never change.
function changeCurrency(next) {
  if (next===currency) return closeDialog();
  const filled = prices.filter(k=>value(k)!=='');
  const finish=()=>{setCurrency(next);closeDialog();render();};
  if (!filled.length) {conversion='';return finish();}
  const body=panel('Switch to '+next+'?');
  body.append(node('p','You have prices in '+currency+'. Enter new prices or use your own exchange rate. Your quantities, times and percentages will stay the same.'));
  const clear=button('Clear prices and use '+next,()=>{
    for (const k of prices) {field(k).value='';touched.delete(k);}
    conversion='';
    finish();
  },'primary');
  const convert=button('Convert my prices',()=>{
    const view=panel('Convert '+currency+' to '+next);
    const label=node('label','1 '+currency+' equals how many '+next+'?');
    const fx=node('input');
    fx.type='text';fx.inputMode='decimal';fx.placeholder='Enter the exchange rate';fx.maxLength=28;
    label.append(fx);
    const info=node('p','Use a rate you have checked. This app does not fetch live rates. Each converted price is rounded to at most 8 decimal places.');
    const warning=node('small','','error');warning.setAttribute('role','alert');
    const apply=button('Apply rate',()=>{
      const updates={};
      try {
        for (const k of filled) updates[k]=C.convert(value(k),fx.value);
      } catch (e) {warning.textContent=e.message;return;}
      for (const [k,v] of Object.entries(updates)) field(k).value=v;
      conversion='Manual exchange rate used: 1 '+currency+' = '+fx.value.trim()+' '+next+'. Check converted prices.';
      finish();
    },'primary');
    view.append(info,label,warning,choices(button('Back',()=>changeCurrency(next)),apply));
    fx.focus();
  });
  const actions=choices(clear,convert,button('Keep '+currency,closeDialog));
  actions.classList.add('stack');
  body.append(actions);
  clear.focus();
}

byId('currency').onclick=()=>{
  const body=panel('Choose currency');
  const input=node('input');
  input.type='search';input.placeholder='Search by name or code, e.g. USD';
  input.setAttribute('aria-label','Search currencies');
  const list=node('div');list.id='list';
  function filter() {
    const q=input.value.trim().toLowerCase();
    list.replaceChildren();
    for (const code of currencyCodes) {
      const name=currencyName(code);
      if (!(code+' '+name).toLowerCase().includes(q)) continue;
      const item=button('',()=>changeCurrency(code),'');
      item.append(node('b',code),node('span',name));
      item.setAttribute('aria-current',String(code===currency));
      list.append(item);
    }
    if (!list.children.length) list.append(node('p','No matches. Try a three-letter currency code.'));
    list.scrollTop=0;
  }
  body.append(input,list);
  filter();input.oninput=filter;
  input.onkeydown=e=>{if(e.key==='Enter' && list.querySelectorAll('button').length===1) list.querySelector('button').click();};
  input.focus();
};
let summaryVisible=false;
if (typeof IntersectionObserver === 'function') {
  const observer=new IntersectionObserver(([entry])=>{
    summaryVisible=entry.isIntersecting;
    show('jump',!!current&&!summaryVisible);
  });
  observer.observe(byId('estimate'));
}
// Share only a fixed, public example. No job, contact or rate data enters a URL.
const demoURL='https://devrites.github.io/laser-job-cost/?demo=plate';
function publicLink(text,url,cls) {
  const link=node('a',text,cls);
  link.href=url;link.target='_blank';link.rel='noopener noreferrer';
  return link;
}
function copyPrompt(body,caption,getText,success) {
  const result=node('p','','response');
  result.setAttribute('role','status');
  const copy=button(caption,async()=>{
    try {
      await navigator.clipboard.writeText(getText());
      result.textContent=success;
    } catch {
      result.textContent='Select the text above and copy it manually.';
    }
  },'outline');
  body.append(copy,result);
  return copy;
}
byId('shareSample').onclick=()=>{
  const body=panel('Share the sample plate');
  body.append(node('p','Anyone with this link can try a quote for ten sample plates. Your own job, prices and drawing stay here.'),
    publicLink(demoURL,demoURL,'publicDemo'));
  copyPrompt(body,'Copy sample link',()=>demoURL,'Link copied. Paste it into a message.');
};
byId('giveFeedback').onclick=()=>{
  const body=panel('Give feedback');
  const prompt='What did you try? What was confusing or missing?';
  const issue=new URL('https://github.com/devrites/laser-job-cost/issues/new');
  issue.searchParams.set('body',['Laser Job Cost '+byId('version').textContent,
    'Please use made-up numbers and leave out private details and drawings.','','What I tried','','What happened','','What would help'].join('\n'));
  body.append(node('p',prompt),node('p','GitHub posts are public. Use made-up prices and leave out drawings, customer names and contact details.'),
    publicLink('Open a public GitHub issue',issue.href,'primary'),
    node('p','No GitHub account? Copy your comment and reply to the person or post that shared the calculator.'));
  const label=node('label','Your comment (stays on this device until you share it)');
  const comment=node('textarea','','publicReply');
  comment.placeholder='I tried the sample. I got stuck when…';
  label.append(comment);body.append(label);
  const copy=copyPrompt(body,'Copy comment',()=>comment.value.trim(),'Copied. Paste it in your reply.');
  copy.disabled=true;
  comment.oninput=()=>{copy.disabled=!comment.value.trim();};
};

initExports();
initTrial();
setCurrency('NPR');
if(new URLSearchParams(location.search).get('demo')==='plate') {
  field('mode').value='drawing';
  resetJob(true);
} else render();

if(new URLSearchParams(location.search).get('trial')==='1')byId('trialOpen').click();
