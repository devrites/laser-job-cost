'use strict';
// All drawing data stays in this tab unless the user saves the job locally.
const drawing = {doc:null,text:'',name:'',g:null,plan:null,requested:0};
const processKeys=['speed','pierce','delay'];
const drawingKeys=['density','edge',...processKeys,'starts'];
function drawingMode(){return value('mode')==='drawing';}
function workshopMode(){return drawingMode()||value('mode')==='workshop';}
const fmt = (n,d=2)=>n.toLocaleString('en-US',{maximumFractionDigits:d});
const decimal = n=>Number(n.toFixed(8)).toFixed(8).replace(/\.?0+$/,'');
function samplePart(){
  const lines=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
    0,'LWPOLYLINE',8,'Outline',90,8,70,1];
  const vertices=[[10,0],[110,0],[120,10],[120,70],[110,80],[10,80],[0,70],[0,10]];
  vertices.forEach(([x,y],i)=>lines.push(10,x,20,y,42,i%2?Math.tan(Math.PI/8):0));
  for(const [x,y,r] of [[60,40,20],[13,13,4],[107,13,4],[13,67,4],[107,67,4]])
    lines.push(0,'CIRCLE',8,'Holes',10,x,20,y,40,r);
  return [...lines,0,'ENDSEC',0,'EOF'].join('\n');
}
function initDrawing() {
  for(const name of Object.keys(DXF.materials)) field('metal').append(new Option(name,name));
  for(const t of [0.5,0.8,1,1.2,1.5,2,2.5,3,4,5,6,8,10,12,16,20,25]) byId('sizes').append(new Option(t,t));
  addField('physical','density','Metal density','kg/m³',{positive:true});
  addField('physical','edge','Extra space on each side','mm',{hint:'Use 0 for the exact rectangle.'});
  addField('times','speed','Average cutting speed','mm/min',{positive:true,hint:'For 2 m/min, enter 2000.'});
  addField('times','pierce','Time for each start','sec',{hint:'Time to pierce the sheet.'});
  addField('times','delay','Other machine time per part','sec',{wide:true,hint:'Include moves between cuts and other delays. Keep setup separate.'});
  addField('manualStarts','starts','Starts per part','starts',{wide:true,hint:'Leave blank to use the drawing count. Enter 0 only for a job with no piercing.',optional:true});
  field('density').defaultValue='7930';
  field('edge').defaultValue='0';
  field('delay').defaultValue='0';
  field('starts').placeholder='Use drawing count';
  byId('file').addEventListener('change',async e=>{
    const f=e.target.files[0];
    if(!f)return;
    e.target.value='';
    if(sample) {
      resetJob(false);
      field('mode').value='drawing';
      field('material').value='weight';
    }
    const ticket=++drawing.requested;
    if(value('unit')!=='kg')field('priceKg').value='';
    field('kg').value='';field('unit').value='kg';
    clearDrawing();
    byId('drawingName').textContent='Reading drawing…';
    render();
    try {
      if(f.size>DXF.limit) throw Error('Choose a DXF smaller than 5 MB.');
      const text=await f.text();
      if(ticket!==drawing.requested)return;
      loadDrawing(text,f.name);
    } catch(err) {
      if(ticket!==drawing.requested)return;
      clearDrawing();
      byId('drawError').textContent=err.message;
    }
    render();
  });
  byId('sampleDXF').onclick=()=>byId('demo').click();
  byId('saveProfile').onclick=()=>profile(true);
  byId('recallProfile').onclick=()=>profile(false);
}

function clearDrawing() {
  Object.assign(drawing,{text:'',name:'',doc:null,g:null,plan:null});
  byId('layerList').replaceChildren();
  byId('drawingName').textContent='';
  byId('review').checked=false;
  byId('manualMass').checked=false;
  byId('drawError').textContent='';
  byId('profileStatus').textContent='';
  show('drawingTools',false);show('verified',false);
  field('starts').value='';
}
function layerNames() {
  return [...byId('layerList').querySelectorAll('input:checked')].map(el=>el.value);
}
function loadDrawing(text,name,selected=null,unit=null) {
  const doc=DXF.read(text);
  clearDrawing();
  Object.assign(drawing,{doc,text,name});
  field('drawingUnit').value=unit===null?doc.unit:unit;
  byId('drawingName').textContent=name+' · '+(doc.unit?'File unit: '+field('drawingUnit').querySelector('option[value="'+doc.unit+'"]').textContent:'File has no recognized unit. Choose the correct unit.');
  for(const [layer,items] of doc.layers) {
    const checkBox=node('input');
    checkBox.type='checkbox';checkBox.value=layer;
    checkBox.checked=!selected||selected.includes(layer);
    const label=node('label');
    label.append(checkBox,node('span',layer+' ('+items.length+')'));
    byId('layerList').append(label);
  }
  show('drawingTools',true);
  measure();
}
function stats(id,entries) {
  byId(id).replaceChildren(...entries.map(([label,n])=>{
    const box=node('div',label);box.append(node('strong',n));return box;
  }));
}
function measure() {
  drawing.g=null;drawing.plan=null;
  byId('review').checked=false;
  field('starts').value='';
  show('preview',false);show('verified',false);
  byId('geometry').replaceChildren();
  byId('warnings').textContent='';
  if(!drawing.doc)return;
  const chosen=layerNames();
  byId('countLayers').textContent=chosen.length+' / '+drawing.doc.layers.size;
  try {
    const g=DXF.analyze(drawing.doc,value('drawingUnit'),chosen);
    drawing.g=g;
    byId('drawError').textContent='';
    const pad=Math.max(g.width,g.height)*0.07+0.001;
    byId('planView').setAttribute('viewBox',[g.minX-pad,-g.minY-g.height-pad,g.width+2*pad,g.height+2*pad].join(' '));
    byId('path').setAttribute('d',g.path);
    byId('bounds').textContent=fmt(g.width,3)+' × '+fmt(g.height,3)+' mm · one part';
    stats('geometry',[['Cut per part',fmt(g.length)+' mm'],['Start estimate',fmt(g.starts)],['Closed paths',fmt(g.closed)]]);
    const notes=[];
    if(g.open) notes.push(g.open+' open path(s). Check for gaps or intentional slits.');
    if(g.branched) notes.push('Paths share endpoints. Enter the actual starts per part under Adjust.');
    if(g.skip) notes.push(g.skip+' segments with zero length skipped.');
    if(drawing.doc.ignored) notes.push(drawing.doc.ignored+' annotation, hatch, point or paper-space items skipped.');
    if(chosen.length<drawing.doc.layers.size) notes.push('Only selected layers are counted.');
    byId('warnings').textContent=notes.join(' ');
    show('preview',true);show('verified',true);
    byId('tuning').open=!!g.branched;
  } catch(e) { byId('drawError').textContent=e.message; }
}
function updateDrawing(key,target) {
  if(key==='mode') {
    drawing.requested++;
    if(drawingMode()) {
      if(!touched.has('material'))field('material').value='weight';
      if(value('unit')!=='kg'&&!byId('manualMass').checked) {
        field('unit').value='kg';field('kg').value='';field('priceKg').value='';
      }
    }
  }
  if(!drawingMode())return;
  const geometryChanged=key==='drawingUnit'||byId('layerList').contains(target);
  if(geometryChanged) measure();
  if(byId('manualMass').checked && (geometryChanged||['pieces','metal','thickness'].includes(key)))field('kg').value='';
  if(key==='metal') field('density').value=DXF.materials[value('metal')]||'';
  if(['metal','thickness','assist','laser'].includes(key)) {
    for(const k of ['speed','pierce']) { field(k).value='';touched.delete(k); }
    byId('profileStatus').textContent='Machine or material changed. Check operating rates and enter matching speeds.';
  }
  if(key==='starts') byId('review').checked=false;
  if(target===byId('manualMass')||key==='material') {
    field('kg').value='';
    if(value('unit')!=='kg'||key==='material')field('priceKg').value='';
    field('unit').value='kg';
  }
}

function drawingLayout() {
  const active=drawingMode();
  const autoMass=active && value('material')==='weight' && !byId('manualMass').checked;
  for(const id of ['drawing','parameters','chargeNote'])show(id,active);
  show('drawingRecap',false);show('planTotals',false);show('massChoice',active && value('material')==='weight');
  if(field('run').readOnly && !active) field('run').value='';
  if(field('kg').readOnly && !autoMass) field('kg').value='';
  field('run').readOnly=active;
  field('kg').readOnly=autoMass;
  field('unit').disabled=autoMass;
  specs.run.label.textContent=active?'Calculated machine time':'Time to cut all pieces';
  specs.kg.label.textContent=autoMass?'Estimated sheet weight':'Weight for all pieces';
  specs.kg.hint.textContent=autoMass?'Based on the rectangle and edge allowance.':'Include the waste charged to this job.';
  if(!active)return '';
  field('run').value='';
  if(autoMass) {field('unit').value='kg';field('kg').value='';}
  drawing.plan=null;
  const g=drawing.g;
  if(!g)return byId('drawError').textContent||'Choose a DXF drawing or try the sample part.';
  const errors=[];
  for(const k of drawingKeys) {
    let message=check(k);
    if(k==='starts'&&value(k)&&!/^\d+$/.test(value(k))) message='Enter a whole number of starts.';
    if(k==='starts'&&g.branched&&!value(k))message='Enter the actual number of starts for these joined paths.';
    const visible=!!message&&(touched.has(k)||!!value(k)||k==='starts');
    byId(k+'Error').hidden=!visible;
    byId(k+'Error').textContent=visible?message:'';
    field(k).setAttribute('aria-invalid',String(visible));
    if(message) errors.push('Check '+specs[k].label.textContent.toLowerCase()+'.');
  }
  try {
    const thick=value('thickness');
    if(!C.parse(thick)) throw Error();
  } catch {return 'Enter a positive sheet thickness in millimeters.';}
  if(check('pieces'))return 'Enter a whole number of pieces.';
  if(errors.length)return errors[0];
  try {
    const plan=DXF.plan(g,{qty:+value('pieces'),speed:+value('speed'),pierce:+value('pierce'),delay:+value('delay'),
      thickness:+value('thickness'),density:+value('density'),edge:+value('edge'),starts:value('starts')?+value('starts'):g.starts});
    drawing.plan=plan;
    field('run').value=decimal(plan.run);
    if(autoMass)field('kg').value=decimal(plan.kg);
    stats('results',[['Total cut',fmt(plan.length/1000,4)+' m'],['Total starts',fmt(plan.pierces)],['Machine time',fmt(plan.run,3)+' min'],
      ['Sheet area',fmt(plan.area,5)+' m²'],['Blank weight',fmt(plan.kg,4)+' kg'],['Per part',fmt(plan.run*60/+value('pieces'),2)+' sec']]);
    byId('timeMath').textContent='Minutes for cutting '+fmt(plan.cut,3)+' + piercing '+fmt(plan.piercing,3)+' + moves '+fmt(plan.travel,3)+'. Setup is added separately.';
    byId('drawingRecap').textContent=fmt(plan.length/1000,4)+' m of cuts · '+fmt(plan.pierces)+' starts · '+fmt(plan.run,3)+' min before setup';
    show('drawingRecap',true);show('planTotals',true);
    if(autoMass&&!+field('kg').value)return 'Use an edge allowance or enter the actual batch weight for this shape.';
    if(!byId('review').checked)return 'Check the drawing preview and tick the box below it before quoting.';
    return '';
  } catch(e){return e.message;}
}
function profile(save) {
  const status=byId('profileStatus');
  if(!drawingMode())return;
  if(sample) {status.textContent='Start a real job to save or use your workshop settings.';return;}
  try {
    if(!C.parse(value('thickness'))||check('density'))throw Error();
  } catch {status.textContent='Check thickness and metal density first.';return;}
  const key='ljc.speed.'+JSON.stringify([value('metal'),+value('thickness'),value('laser'),value('assist'),value('density')]);
  try {
    if(save) {
      if(processKeys.some(k=>check(k))) {status.textContent='Enter a speed, start time and move time first.';return;}
      const speeds=processKeys.map(value);
      localStorage.setItem(key,JSON.stringify(speeds));
      status.textContent='Saved locally for this metal, density, thickness, laser and gas. Recheck move time for each drawing.';
    } else {
      const rates=JSON.parse(localStorage.getItem(key));
      if(!rates) {status.textContent='No matching speeds saved in this browser.';return;}
      processKeys.forEach((k,i)=>field(k).value=rates[i]);
      status.textContent='Loaded. Check time between cuts for this drawing.';
      render();
    }
  } catch {status.textContent='This browser cannot access saved speeds.';}
}
function drawingRows() {
  if(!drawingMode()||!drawing.plan)return [];
  const p=drawing.plan,g=drawing.g;
  return [['Drawing',drawing.name],['Selected layers',layerNames().join(', ')],['Laser and gas',value('laser')+' · '+value('assist')],
    ['Size per part (mm)',fmt(g.width,3)+' × '+fmt(g.height,3)],['Total cut (mm)',p.length],['Starts',p.pierces],
    ['Blank area (m²)',p.area],['Blank weight (kg)',p.kg],['Density (kg/m³)',+value('density')],['Edge (mm)',+value('edge')],
    ['Average speed (mm/min)',+value('speed')],['Pierce time (s/start)',+value('pierce')],['Other time (s/part)',+value('delay')]];
}
