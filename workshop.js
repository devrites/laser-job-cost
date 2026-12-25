'use strict';
function initTrial() {
  const T=Trial,key='laser-job-cost.trial.1';
  const box=byId('trialBox'),content=byId('trialContent');
  let slots=T.empty(),revision=null,blocked=false;
  const err=msg=>{throw Error(msg);};
  const action=(text,handler,cls='outline')=>button(text,handler,cls);
  const mark=(n,unit='')=>n==null?'—':fmt(n,2)+unit;
  const moneyFor=(n,code)=>new Intl.NumberFormat('en-US',{style:'currency',currency:code,currencyDisplay:'code'}).format(n);
  const display=(v,k,code)=>k==='cost'?moneyFor(v,code):fmt(v,8)+' min';
  const index=i=>'Job '+String(i+1).padStart(2,'0');
  const inputData=()=>({format:T.format,slots});
  function frame(title) {
    byId('trialTitle').textContent=title;
    content.replaceChildren();
    if(!box.open)box.showModal();
    box.scrollTop=0;
    byId('trialClose').focus({preventScroll:true});
  }
  const hint=(msg,cls='trialHint')=>node('p',msg,cls);
  const alert=()=>{
    const n=hint('','trialError');
    n.setAttribute('role','alert');
    return n;
  };
  function load() {
    try {
      const raw=localStorage.getItem(key);
      slots=raw===null?T.empty():T.validate(JSON.parse(raw),currencyCodes);
      revision=raw;blocked=false;
    } catch {blocked=true;}
  }
  function commit(next) {
    if(blocked)err('Storage unavailable. Use a regular browser window with local storage enabled.');
    const rows=T.validate({format:T.format,slots:next},currencyCodes);
    const value=JSON.stringify({format:T.format,slots:rows});
    if(localStorage.getItem(key)!==revision)err('The trial changed in another tab. Close this window and open the trial again.');
    try {localStorage.setItem(key,value);}catch{err('Unable to save. Check browser storage and try again.');}
    revision=value;slots=rows;
  }
  function change(i,entry) {
    const next=slots.slice();
    next[i]=entry;
    commit(next);
  }
  function download(text,name,type) {
    const a=node('a');
    a.href=URL.createObjectURL(new Blob([text],{type}));
    a.download=name;
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  function chooseFile() {
    const input=node('input');input.type='file';input.accept='.json,application/json';
    input.onchange=async()=>{
      const f=input.files[0];if(!f)return;
      try {
        if(f.size>100000)err('Choose a small Laser Job Cost trial backup.');
        const next=T.validate(JSON.parse(await f.text()),currencyCodes);
        if(!next.some(Boolean))err('The backup is empty.');
        frame('Restore trial?');
        const msg=alert();
        content.append(hint('This backup has '+next.filter(Boolean).length+' jobs. Only restore a file you trust. Your saved quotes stay unchanged.'),msg,
          choices(action('Cancel',home),action('Restore jobs',()=>{
            try{commit(next);home();}catch(e){msg.textContent=e.message;}
          },'primary')));
      } catch {home();content.prepend(hint('Unable to read this backup. Choose a valid Laser Job Cost trial JSON file.','trialError'));}
    };
    input.click();
  }
  function cards(parent,items) {
    const cards=node('div',undefined,'trialCards');
    for(const [label,value] of items) {
      const card=node('div');card.append(node('small',label),node('strong',value));cards.append(card);
    }
    parent.append(cards);
  }
  function home() {
    frame('Workshop trial');
    if(blocked) {
      content.append(hint('This browser could not open the trial data. Check your storage settings or try a regular window. No records have been overwritten.','trialError'));
      return;
    }
    const s=T.summary(slots),free=slots.indexOf(null),any=slots.some(Boolean);
    const header=node('div',undefined,'trialSummary');
    header.append(node('b',s.count+' of 10 comparisons complete'));
    const meter=node('progress');meter.value=s.count;meter.max=10;meter.setAttribute('aria-label','Complete comparisons');
    header.append(meter);
    if(s.count) {
      cards(header,[['Average cost error',mark(s.cost.mae,'%')],['Average run time error',mark(s.run.mae,'%')]]);
      header.append(hint('Average error ignores the direction. Each completed job counts equally.'));
    } else header.append(hint('Save the original estimate for one batch. After cutting, enter its actual cost and machine time.'));
    if(s.waiting||s.review)header.append(hint(s.waiting+' awaiting measurements · '+s.review+' retrospective checks excluded'));
    content.append(header);
    const buttons=node('div',undefined,'trialButtons');
    const fromQuote=!sample&&current?.job.mode==='workshop';
    if(free>=0) {
      if(fromQuote)buttons.append(action('Use current estimate',()=>editPlan(free,true),'primary'));
      buttons.append(action('Enter a job by hand',()=>editPlan(free,false),fromQuote?'outline':'primary'));
    }
    buttons.append(action('Practice with an example',()=>editActual(-1),''));
    content.append(buttons);
    if(!fromQuote&&free>=0)content.append(hint('To fill in costs automatically, finish a real estimate using Workshop costs or From a DXF drawing. Examples stay separate.'));
    if(any) {
      const list=node('div',undefined,'trialList');
      slots.forEach((r,i)=>{
        if(!r)return;
        const label=action('',()=>editActual(i),'trialItem');
        const title=node('span');title.append(node('strong',index(i)+' · '+r.plan.code),node('small',r.plan.metal+' · '+r.plan.thickness+' mm · '+r.plan.qty+' pcs'));
        const state=r.plan.kind==='review'?'Review only':T.valid(r)?'Complete':r.actual?'Finish job':'Add actuals';
        label.append(title,node('b',state+' ›'));list.append(label);
      });
      content.append(list);
    }
    if(s.count) {
      const group=node('details',undefined,'trialDetails');
      group.append(node('summary','Check timing by machine and material'));
      group.append(hint('Compare similar batches only. The time factor is total measured minutes divided by total planned minutes. A factor of 1.10 means the jobs took 10% longer. It never changes cutting settings.'));
      for(const g of T.groups(slots)) {
        const factor=g.factor===null?'Need '+(3-g.count)+' more':fmt(g.factor,3)+' ×';
        row(group,g.title+' · '+g.count+' jobs',factor);
      }
      group.append(hint('Three jobs per group is a starting point for review. Check part complexity and delays and test on a new job before revising estimates.'));
      content.append(group);
    }
    const files=node('div',undefined,'trialButtons');
    if(any) {
      files.append(action('Back up private data',()=>download(JSON.stringify(inputData(),null,2),'LaserJobCost-private-trial.json','application/json')));
      if(s.count)files.append(action('Download anonymous report',()=>download(T.report(slots),'LaserJobCost-trial-summary.txt','text/plain')));
    } else files.append(action('Restore private backup',chooseFile));
    content.append(files,hint('Only this browser stores the trial. Back up before switching devices or clearing site data. Restore into an empty trial. The summary leaves out codes, amounts and machine details.'));
  }
  function addField(grid,key,label,initial='',type='text') {
    const wrap=node('label',label,'field');
    const el=node(Array.isArray(type)?'select':'input');
    if(Array.isArray(type)) {
      for(const v of type)el.append(new Option(...(Array.isArray(v)?v:[v,v])));
    } else {
      el.type='text';el.maxLength=36;
      if(type==='num')el.inputMode='decimal';
    }
    el.id='trial-'+key;
    el.value=type==='num'&&typeof initial==='number'&&initial>0&&initial<1e-6?initial.toFixed(8):initial??'';
    el.autocomplete='off';
    wrap.append(el);grid.append(wrap);
    return el;
  }
  const get=fields=>Object.fromEntries(Object.entries(fields).map(([k,x])=>[k,x.value.trim()]));
  function editPlan(i,use) {
    frame(index(i)+' · Original estimate');
    const d=use&&drawingMode(),f={},grid=node('div',undefined,'grid trialGrid');
    const add=(k,...rest)=>f[k]=addField(grid,k,...rest);
    const job=use?current.job:null,code=use?job.currency:currency;
    content.append(hint('One code per batch. Use a private reference like J01. Leave out customer names. The plan locks when saved.'));
    add('code','Batch code','J'+String(i+1).padStart(2,'0'));
    add('kind','When was it estimated?','',[['Choose one',''],['Before cutting','before'],['Rebuilt afterwards','review']]);
    add('machine','Machine ID or output',d?value('laser'):'');
    add('qty','Number of pieces',job?.pieces,'num');
    add('metal','Material and grade',d?value('metal'):'');
    add('thickness','Thickness (mm)',d?value('thickness'):'','num');
    add('gas','Cutting gas',d?value('assist'):'');
    add('currency','Currency',code,currencyCodes);
    add('run','Planned run (min)',job?.run,'num');
    add('setup','Planned setup (min)',job?.setup,'num');
    add('cost','Planned shop cost',use?current.bill.cost:'','num');
    f.cost.parentElement.classList.add('wide');
    if(use) {
      for(const k of ['qty','run','setup','cost'])f[k].readOnly=true;
      f.currency.disabled=true;
    }
    const msg=alert();
    content.append(grid,hint('Enter the full batch cost with overhead, excluding profit and tax. Run time includes cutting, piercing and moves. Keep setup separate. Use 0 for no setup.'),hint('Saved locally. Anyone using this browser profile may see job costs.'),msg,
      choices(action('Back',home),action('Save estimate',()=>{
        try {
          const raw=get(f);
          if(Object.values(raw).some(v=>!v))err('Fill in each field, including when you made this estimate.');
          const p=T.plan(raw);
          if(use&&p.cost!==current.bill.cost)err('Check the cost on the estimate.');
          change(i,{plan:p,actual:null});home();
        } catch(e){msg.textContent=e.message;}
      },'primary')));
    f.code.focus();
  }
  function confirmRemoval(i) {
    frame('Remove '+index(i)+'?');
    const msg=alert();
    content.append(hint('This removes '+slots[i].plan.code+' and its measurements from the trial. Keep a backup first. Saved quotes stay unchanged.'),msg,
      choices(action('Keep job',()=>editActual(i)),action('Remove job',()=>{
        try{change(i,null);home();}catch(e){msg.textContent=e.message;}
      },'primary')));
  }
  function editActual(i) {
    const demo=i<0;
    const r=demo?{plan:{cost:900,run:18,setup:5,currency:'NPR',qty:10,machine:'2 kW',metal:'Steel',gas:'Air',thickness:3,kind:'before'},
      actual:{cost:1000,run:20,setup:5,reason:'Unclear'}}:slots[i];
    const p=r.plan,a=r.actual;
    frame(demo?'Practice only':index(i)+' · '+p.code);
    if(demo)content.append(hint('Fictional figures. Try changing the actual cost. This example cannot be saved.','practiceNotice'));
    else if(p.kind==='review')content.append(hint('Retrospective check. Excluded from the trial summary.','practiceNotice'));
    content.append(hint([p.machine,p.metal,p.thickness+' mm',p.gas,p.qty+' pcs'].join(' · ')));
    cards(content,[['Planned shop cost',moneyFor(p.cost,p.currency)],['Planned run',display(p.run,'run',p.currency)],['Planned setup',display(p.setup,'setup',p.currency)]]);
    content.append(hint('Use the cost record and machine log for this batch. Leave unknown measurements blank. Enter setup separately.'));
    const grid=node('div',undefined,'grid trialGrid');
    const cost=addField(grid,'realCost','Actual shop cost ('+p.currency+')',a?.cost,'num');
    const run=addField(grid,'realRun','Actual run (min)',a?.run,'num');
    const setup=addField(grid,'realSetup','Actual setup (min)',a?.setup,'num');
    const reason=addField(grid,'reason','Likely cause',a?.reason||'Unclear',T.reasons);
    const check=node('input');check.type='checkbox';check.id='trial-ok';
    const label=node('label',undefined,'trialCheck');
    label.append(check,node('span','Same batch and currency. I checked the actuals against independent records, excluding profit and tax.'));
    const result=node('div',undefined,'trialDelta');
    result.setAttribute('aria-live','polite');
    const msg=alert();
    const read=checked=>T.actual({...get({cost,run,setup,reason}),checked},p);
    function preview() {
      result.replaceChildren();msg.textContent='';
      if(!run.value&&!cost.value&&!setup.value)return;
      try {
        const data=read(true);
        for(const [k,title] of [['cost','Cost'],['run','Run time'],['setup','Setup']]) {
          const d=T.diff(p[k],data[k]);if(!d)continue;
          const status=d.delta===0?'Matched':display(Math.abs(d.delta),k,p.currency)+(d.delta>0?' high':' low');
          row(result,title+' estimate',status+(d.percent!==null&&d.delta!==0?' ('+mark(Math.abs(d.percent),'%')+')':''));
        }
        if(data.run===null||data.cost===null)result.append(hint('Both cost and run time are needed to count this job.'));
      }catch(e){msg.textContent=e.message;}
    }
    grid.oninput=()=>{check.checked=false;preview();};
    content.append(grid,result);
    if(!demo)content.append(label);
    const buttons=choices(action('Back',home));
    if(!demo)buttons.append(action('Save actuals',()=>{
      try {
        const data=read(check.checked);
        if((a?.cost!=null&&data.cost===null)||(a?.run!=null&&data.run===null)||(a?.setup!=null&&data.setup===null))
          err('Keep the saved measurements or remove the entire job.');
        change(i,{plan:p,actual:data});home();
      } catch(e){msg.textContent=e.message;}
    },'primary'));
    content.append(msg,buttons);
    if(!demo)content.append(action('Remove this job',()=>confirmRemoval(i),'trialRemove'));
    preview();
  }
  const open=()=>{load();home();};
  byId('trialOpen').onclick=open;
  byId('trialEstimate').onclick=()=>{load();const i=slots.indexOf(null);if(!blocked&&i>=0&&!sample&&current?.job.mode==='workshop')editPlan(i,true);else home();};
  byId('trialClose').onclick=()=>box.close();
  box.addEventListener('close',()=>content.replaceChildren());
}
