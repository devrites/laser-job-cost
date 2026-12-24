'use strict';
// Local job store. No analytics, external fonts, upload service or cloud database.
let logoTicket=0;
function setBadge(src) {
  logoTicket++;
  const badge=byId('badge');
  if(src)badge.src=src;else badge.removeAttribute('src');
  badge.hidden=!src;
  show('removeBadge',!!src);
  byId('logoInfo').textContent=src?'Included on the printout.':'PNG or JPG up to 1 MB. Check print preview before sharing.';
}
async function selectBadge() {
  const input=byId('logoFile'),file=input.files[0];
  if(!file)return;
  input.value='';
  const ticket=++logoTicket;
  try {
    if(!['image/png','image/jpeg'].includes(file.type)||file.size>1048576)throw Error();
    const raw=await new Promise((ok,no)=>{
      const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=no;reader.readAsDataURL(file);
    });
    const probe=new Image();probe.src=raw;await probe.decode();
    if(probe.width*probe.height>16000000)throw Error();
    if(ticket!==logoTicket)return;
    setBadge(raw);
    render();
  }catch {
    if(ticket===logoTicket)byId('logoInfo').textContent='Unable to use this logo. Choose a smaller PNG or JPG, up to 1 MB.';
  }
}

function jobDB(action) {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('laser-job-cost-v3',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('jobs',{keyPath:'id',autoIncrement:true});
    request.onerror=request.onblocked=()=>reject(Error('Storage unavailable'));
    request.onsuccess=()=>{
      const db=request.result,tx=db.transaction('jobs','readwrite');
      const op=action(tx.objectStore('jobs'));
      tx.oncomplete=()=>{db.close();resolve(op.result);};
      tx.onabort=tx.onerror=()=>{db.close();reject(Error('Storage unavailable'));};
    };
  });
}
const contactKeys=['company','contact','client','message','ref'];
function snapshot() {
  const data={};
  const keys=['mode','material','pieces','title','unit','period',...contactKeys,...Object.keys(specs)];
  if(drawingMode()) keys.push('laser','assist','thickness','metal','drawingUnit');
  for(const k of keys)data[k]=value(k);
  return {data,currency,sample,conversion,time:Date.now(),summary:money(current.bill.total),
    logo:byId('badge').hidden?'':byId('badge').src,
    drawing:drawingMode()?{text:drawing.text,name:drawing.name,layers:layerNames(),actual:byId('manualMass').checked}:null};
}
function saveJob() {
  if(!current)return;
  const job=snapshot(),body=panel('Save on this device');
  const input=node('input');input.maxLength=85;input.value=value('title')||'Laser job';
  const label=node('label','Saved job name');label.append(input);
  const warning=node('p','This browser will store the job, including prices, drawing and contact details. Anyone using this browser profile may be able to open it. Clearing site data removes saved jobs.');
  const confirm=button('Save a copy',async()=>{
    if(!input.value.trim()){input.focus();return;}
    job.name=input.value.trim();
    confirm.disabled=true;
    try {
      await jobDB(s=>s.add(job));
      closeDialog();byId('feedback').textContent='Saved. Open Saved jobs to use it again.';
    } catch {
      warning.textContent='Could not save. Check available storage or use a regular browser window. Print a copy before closing.';
      confirm.disabled=false;
    }
  },'primary');
  body.append(label,warning,choices(button('Cancel',closeDialog),confirm));input.select();
}

function restore(job) {
  resetJob(false);
  for(const [k,v] of Object.entries(job.data)) if(field(k))field(k).value=v;
  sample=job.sample;conversion=job.conversion;setCurrency(job.currency);setBadge(job.logo);
  if(job.drawing) {
    loadDrawing(job.drawing.text,job.drawing.name,job.drawing.layers,job.data.drawingUnit);
    field('starts').value=job.data.starts;
    byId('manualMass').checked=job.drawing.actual;
    byId('review').checked=!!sample;
    byId('tuning').open=!!job.data.starts||!!drawing.g?.branched;
  }
  byId('quoteDetails').open=!!job.logo||contactKeys.some(k=>value(k));
  byId('options').open=!!(+job.data.tax||+job.data.extras);
  render();
}
async function listJobs() {
  const body=panel('Saved jobs');
  body.append(node('p','Looking for jobs in this browser…'));
  try {
    const jobs=await jobDB(s=>s.getAll());
    body.replaceChildren(node('p',jobs.length?'Open a saved copy or remove it from this device.':'No jobs saved in this browser. Finish an estimate and choose Save job.'));
    for(const job of jobs.reverse()) {
      const item=node('div',undefined,'jobItem');
      const title=(job.sample?'Example · ':'')+job.name+' · '+job.summary+' · '+new Date(job.time).toLocaleDateString();
      const load=button(title,()=>{
        closeDialog();
        confirmReplace('Replace the current job?','Open saved job',()=>restore(job));
      });
      const remove=button('Delete',()=>{
        const box=panel('Delete this saved copy?');
        box.append(node('p',title),node('p','This permanently removes this copy from this browser.'),
          choices(button('Cancel',listJobs),button('Delete copy',async()=>{try{await jobDB(s=>s.delete(job.id));listJobs();}catch{box.append(node('p','Unable to delete the copy.'));}},'primary')));
      });
      item.append(load,remove);body.append(item);
    }
  }catch {body.replaceChildren(node('p','Saved jobs are unavailable in this browser. Try a normal browser window.'));}
}

// Minimal Office Open XML writer. Untrusted strings are always inline text.
// ZIP entries are stored uncompressed so the workbook needs no dependencies.
function archive(items) {
  const encoder=new TextEncoder();
  const little=(n,size=4)=>Array.from({length:size},(_,i)=>(n>>>(8*i))&255);
  const word=n=>little(n,2);
  const crc32=bytes=>{
    let crc=-1;
    for(const byte of bytes) {
      crc^=byte;
      for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
    }
    return (~crc)>>>0;
  };
  let length=0;
  const contents=[],directory=[];
  for(const [key,text] of Object.entries(items)) {
    const name=encoder.encode(key),data=encoder.encode(text);
    const common=[...word(20),...word(0),...word(0),...word(0),...word(33),...little(crc32(data)),...little(data.length),...little(data.length),...word(name.length),...word(0)];
    const header=new Uint8Array([80,75,3,4,...common,...name]);
    contents.push(header,data);
    directory.push(...[80,75,1,2,...word(20),...common,...word(0),...word(0),...word(0),...little(0),...little(length),...name]);
    length+=header.length+data.length;
  }
  const count=Object.keys(items).length;
  const end=[80,75,5,6,0,0,0,0,...word(count),...word(count),...little(directory.length),...little(length),0,0];
  return new Blob([...contents,new Uint8Array(directory),new Uint8Array(end)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
function workbook(rows) {
  const pkg='http://schemas.openxmlformats.org/package/2006';
  const ss='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const xml=v=>String(v).replace(/[\x00-\x08\x0B-\x1F]/g,'').slice(0,32000).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const rowText=rows.map((r,i)=>{
    const cells=r.map((v,j)=>{
      const ref=String.fromCharCode(65+j)+(i+1);
      const style=r.length===1?1:0;
      return typeof v==='number'?'<c r="'+ref+'"><v>'+v+'</v></c>':'<c r="'+ref+'" s="'+style+'" t="inlineStr"><is><t>'+xml(v)+'</t></is></c>';
    });
    return '<row r="'+(i+1)+'">'+cells.join('')+'</row>';
  }).join('');
  const prefix='application/vnd.openxmlformats-officedocument.spreadsheetml.';
  return archive({
    '[Content_Types].xml':'<Types xmlns="'+pkg+'/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="'+prefix+'sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="'+prefix+'styles+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="'+prefix+'worksheet+xml"/></Types>',
    '_rels/.rels':'<Relationships xmlns="'+pkg+'/relationships"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml':'<workbook xmlns="'+ss+'" xmlns:r="'+rel+'"><sheets><sheet name="Internal costs" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':'<Relationships xmlns="'+pkg+'/relationships"><Relationship Id="rId1" Type="'+rel+'/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="'+rel+'/styles" Target="styles.xml"/></Relationships>',
    'xl/styles.xml':'<styleSheet xmlns="'+ss+'"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FF086859"/><sz val="12"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
    'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+ss+'"><cols><col min="1" max="1" width="38" customWidth="1"/><col min="2" max="2" width="46" customWidth="1"/><col min="3" max="3" width="16" customWidth="1"/></cols><sheetData>'+rowText+'</sheetData></worksheet>'
  });
}
function exportExcel() {
  if(!current)return;
  const {job,bill}=current;
  const rows=[[heading(true)],['Job',job.title],['Quote number',value('ref')],['Prepared for',value('client')],
    ['Workshop',value('company')],['Date',new Date().toLocaleDateString('en-GB')],['Currency',currency],
    ['Method',drawingMode()?'DXF':methodLabel[job.mode]],['Quantity',+job.pieces],['Material charge',stockText[job.material]]];
  if(conversion)rows.push(['Conversion',conversion]);
  if(drawingMode())rows.push(['Drawing and material'],['Material',value('metal')],['Thickness',+value('thickness'),'mm'],...drawingRows());
  rows.push(['Inputs']);
  for(const k of [...methods[job.mode],...materialKeys[job.material],'extras','tax'])
    rows.push([specs[k].label.textContent,+job[k],specs[k].suffix.textContent]);
  rows.push(['Breakdown']);
  for(const [key,n] of Object.entries(bill.rows))rows.push([labels[key],n,currency]);
  if(job.mode==='workshop')rows.push(['Total cost before markup',bill.cost,currency]);
  rows.push(['Before tax',bill.subtotal,currency],['Tax',bill.tax,currency],['Total',bill.total,currency],['Average per piece',bill.average,currency]);
  const link=node('a');link.href=URL.createObjectURL(workbook(rows));link.download='LaserJobCost-internal.xlsx';
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
function initExports() {
  byId('logoFile').onchange=selectBadge;
  byId('removeBadge').onclick=()=>{setBadge('');render();};
  byId('save').onclick=saveJob;
  byId('jobs').onclick=listJobs;
  byId('excel').onclick=exportExcel;
}
