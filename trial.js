/* Ten-job workshop check. No link to the customer quote or saved drawing data. */
'use strict';
const Trial=(()=>{
  const capacity=10;
  const format='laser-job-cost/trial/1';
  const reasons=['Unclear','Material or scrap','Setup or handling','Cutting or moves','Gas or electricity','Labor or overhead','Rework','No issue'];
  const fail=message=>{throw new Error(message);};
  function number(raw,name,places=8,allowZero=false) {
    // JSON may encode very small decimal minutes using scientific notation.
    const s=typeof raw==='number'&&raw>0&&raw<1e-6&&Number(raw.toFixed(8))===raw
      ?raw.toFixed(8):String(raw??'').trim();
    if(!['number','string'].includes(typeof raw)||!/^\d{1,12}(\.\d{1,8})?$/.test(s)||
        (s.split('.')[1]||'').length>places||(!allowZero&&+s===0))
      fail(name+' must be '+(allowZero?'zero or more':'above zero')+' with up to '+places+' decimal places.');
    return +s;
  }
  function text(raw,name,max) {
    if(typeof raw!=='string'||!raw.trim()||raw.length>max||/[\x00-\x1f]/.test(raw))fail('Check '+name+'.');
    return raw.trim();
  }
  function plan(raw) {
    const code=text(raw.code,'the job code',24).toUpperCase();
    if(!/^[A-Z0-9][A-Z0-9_-]*$/.test(code))fail('Use a short job code with letters, digits, dashes or underscores.');
    if(!['before','review'].includes(raw.kind))fail('Choose when the estimate was made.');
    if(typeof raw.currency!=='string'||!/^[A-Z]{3}$/.test(raw.currency))fail('Check the currency.');
    const digits=new Intl.NumberFormat('en',{style:'currency',currency:raw.currency}).resolvedOptions().maximumFractionDigits;
    const qty=number(raw.qty,'Piece count',0);
    if(qty>1e9)fail('Check the number of pieces.');
    return {code,kind:raw.kind,currency:raw.currency,qty,
      machine:text(raw.machine,'the machine',28),metal:text(raw.metal,'the material',36),
      thickness:number(raw.thickness,'Thickness',5),gas:text(raw.gas,'the gas',24),
      cost:number(raw.cost,'Estimated shop cost',digits),run:number(raw.run,'Estimated run time'),
      setup:number(raw.setup,'Estimated setup time',8,true)};
  }
  function actual(raw,plan) {
    if(!raw||raw.checked!==true)fail('Confirm these are independent records for the same batch.');
    const digits=new Intl.NumberFormat('en',{style:'currency',currency:plan.currency}).resolvedOptions().maximumFractionDigits;
    const optional=(v,name,places,zero=false)=>v===null||v===undefined||v===''?null:number(v,name,places,zero);
    const cost=optional(raw.cost,'Actual shop cost',digits);
    const run=optional(raw.run,'Actual run time',8);
    const setup=optional(raw.setup,'Actual setup time',8,true);
    if(run===null&&cost===null)fail('Enter at least one recorded cost or run time.');
    if(!reasons.includes(raw.reason))fail('Choose a reason from the list.');
    return {cost,run,setup,reason:raw.reason,checked:true};
  }
  const empty=()=>Array(capacity).fill(null);
  function validate(data,allowed) {
    if(data?.format!==format||!Array.isArray(data.slots)||data.slots.length!==capacity)fail('Select a ten-job backup from Laser Job Cost.');
    const codes=new Set();
    return data.slots.map(entry=>{
      if(entry===null)return null;
      const p=plan(entry.plan);
      if(allowed&&!allowed.includes(p.currency))fail('Unsupported currency in backup.');
      if(codes.has(p.code))fail('Job code '+p.code+' is already in the trial.');
      codes.add(p.code);
      const a=entry.actual===null?null:actual(entry.actual,p);
      return {plan:p,actual:a};
    });
  }
  function diff(estimate,recorded) {
    if(recorded==null)return null;
    const delta=estimate-recorded;
    return {delta,percent:recorded===0?null:delta/recorded*100};
  }
  const paired=r=>r?.actual?.cost!=null&&r.actual.run!=null;
  const valid=r=>r?.plan.kind==='before'&&paired(r);
  function summary(slots) {
    const rows=slots.filter(valid);
    const stats=key=>{
      if(!rows.length)return {bias:null,mae:null};
      const percentages=rows.map(r=>diff(r.plan[key],r.actual[key]).percent);
      const mean=a=>a.reduce((sum,n)=>sum+n,0)/a.length;
      return {bias:mean(percentages),mae:mean(percentages.map(Math.abs))};
    };
    return {count:rows.length,review:slots.filter(r=>r?.plan.kind==='review').length,
      waiting:slots.filter(r=>r?.plan.kind==='before'&&!paired(r)).length,
      cost:stats('cost'),run:stats('run')};
  }
  // Ratio of total times, grouped by the recorded process. This is a planning
  // comparison only. It never changes a quote or any machine setting.
  function groups(slots) {
    const list=new Map();
    for(const r of slots.filter(valid)) {
      const p=r.plan;
      const title=[p.machine,p.metal,p.thickness+' mm',p.gas];
      const key=JSON.stringify(title.map(s=>s.toLowerCase()));
      const group=list.get(key)||{title:title.join(' · '),count:0,planned:0,measured:0};
      group.planned+=p.run;group.measured+=r.actual.run;group.count++;
      list.set(key,group);
    }
    return Array.from(list.values(),g=>({...g,factor:g.count>=3?g.measured/g.planned:null}));
  }
  function report(slots) {
    const s=summary(slots);
    const percentage=x=>x===null?'Pending':x.toFixed(2)+'%';
    return ['LASER JOB COST  /  WORKSHOP TRIAL',new Date().toISOString().slice(0,10),'',
      s.count+' of '+capacity+' complete comparisons',
      s.waiting+' awaiting measurements, '+s.review+' retrospective checks excluded.',
      s.count===0?'No measured comparisons yet.':s.count<capacity?'Preliminary results. Trial in progress.':'Ten comparisons recorded. This is a local sample.',
      '', 'Mean absolute percentage error',
      'Shop cost   '+percentage(s.cost.mae),'Run time    '+percentage(s.run.mae),
      '', 'Mean signed percentage error',
      'Shop cost   '+percentage(s.cost.bias),'Run time    '+percentage(s.run.bias),
      '', 'Each job counts equally. Error = 100 × (estimate − actual) / actual.',
      'Positive values mean the estimate was high. Absolute errors ignore the sign.',
      'Only estimates made before cutting with both actual cost and run time count.',
      'Cost excludes profit and tax. Run time excludes setup.',
      'Records are entered by the workshop and have not been independently audited.',
      'Check the sample and local conditions before applying results to other jobs.'].join('\n');
  }
  return {capacity,format,reasons,plan,actual,empty,validate,paired,valid,diff,summary,groups,report};
})();
if(typeof module!=='undefined')module.exports=Trial;
