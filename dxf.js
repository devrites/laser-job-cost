/* Linear and circular 2D DXF geometry. All analysis results use mm. */
'use strict';
const DXF = (() => {
  const limit = 5 * 1024 * 1024;
  const units = {1:25.4,2:304.8,4:1,5:10,6:1000};
  const materials = {'Stainless steel':7930,'Mild steel':7850,'Aluminum':2700,'Brass':8500,'Copper':8960,'Titanium':4500,'Custom material':null};
  const TAU = Math.PI*2, tol = 0.01;
  const radians = d => d*TAU/360;
  const distance = (a,b) => Math.hypot(b[0]-a[0],b[1]-a[1]);
  const wrap = a => ((a%TAU)+TAU)%TAU;
  const fail = msg => {throw new Error(msg);};
  function numeric(s) {
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s) || !Number.isFinite(+s))
      fail('A coordinate or size is missing or invalid. Export the drawing again.');
    return +s;
  }
  const at = (r,k,alt) => r.find(t=>t[0]===k)?.[1] ?? alt;
  const num = (r,k,alt) => numeric(at(r,k,alt));
  const point = (r,k=10) => [num(r,k),num(r,k+10)];
  function read(text) {
    if (typeof text!=='string'||text.length>limit) fail('Choose a DXF smaller than 5 MB.');
    if (text.includes('\0')||text.startsWith('AutoCAD Binary')) fail('Choose a text (ASCII) DXF. Binary files cannot be read.');
    const lines=text.replace(/^\uFEFF/,'').trimEnd().split(/\r\n|\n|\r/);
    if (lines.length%2 || lines.length>500000) fail('Incomplete or overly complex DXF. Export one flat part.');
    let records=[],section='',unit='',active=false,ended=false,record,found=false;
    for(let i=0;i<lines.length;i+=2) {
      const raw=lines[i].trim(), s=lines[i+1].trim();
      if(!/^\d{1,4}$/.test(raw)) fail('Invalid DXF group code. Export a text DXF.');
      const k=Number(raw);
      if(k===999) continue;
      if(k===0) {
        const type=s.toUpperCase();
        record=null;
        if(type==='SECTION') {section='?';continue;}
        if(type==='ENDSEC') {if(section==='ENTITIES') ended=true;section='';continue;}
        if(type==='EOF') {active=true;break;}
        if(section==='ENTITIES') {
          if(records.length>=40000) fail('Too many shapes. Export one part at a time.');
          record={type,r:[]};records.push(record);
        }
      } else if(section==='?' && k===2) {
        section=s.toUpperCase();
        if(section==='ENTITIES') found=true;
      } else if(section==='HEADER' && k===9 && s==='$INSUNITS') {
        if(+lines[i+2]===70) unit=String(+lines[i+3]);
      } else if(record) record.r.push([k,s]);
    }
    if(!found||!ended||!active) fail('This DXF needs a complete ENTITIES section and EOF. Export one part again.');
    let layers=new Map(),ignored=0;
    const notes=new Set(['TEXT','MTEXT','DIMENSION','LEADER','MULTILEADER','POINT','VIEWPORT','ATTDEF','ATTRIB','TOLERANCE','HATCH']);
    for(let i=0;i<records.length;i++) {
      const item=records[i], {type,r}=item;
      if(type==='POLYLINE') {
        item.vertices=[];
        while(records[i+1]?.type==='VERTEX') item.vertices.push(records[++i].r);
        if(records[++i]?.type!=='SEQEND') fail('Incomplete POLYLINE. Check the end of the drawing.');
      }
      if(num(r,67,0)===1 || notes.has(type)) {ignored++;continue;}
      const layer=at(r,8,'0')||'0';
      if(!layers.has(layer)) layers.set(layer,[]);
      layers.get(layer).push(item);
    }
    if(!layers.size) fail('No cutting geometry found in model space.');
    if(layers.size>150) fail('Too many layers. Export the cut layers only.');
    return {layers,ignored,unit:units[unit]?unit:''};
  }

  function analyze(doc,unit,selected=Array.from(doc.layers.keys())) {
    const factor=units[unit];
    if(!factor) fail('Choose the drawing unit before measuring.');
    let segments=[],shapeCount=0,skip=0;
    const push=e=>{
      if(segments.length>=30000) fail('Too many segments. Export a simpler drawing.');
      segments.push(e);
    };
    const xy=(r,k=10)=>point(r,k).map(x=>x*factor);
    const onCircle=(c,r,t)=>[c[0]+r*Math.cos(t),c[1]+r*Math.sin(t)];
    function arc(c,r,t,sweep,closed=false) {
      if(!(r>0)||!Number.isFinite(r)||Math.abs(sweep)<1e-12) fail('Invalid radius or empty arc.');
      const a=onCircle(c,r,t),b=onCircle(c,r,t+sweep);
      push({a,b,c,r,t,sweep,closed,length:r*Math.abs(sweep)});
    }
    function edge(a,b,bulge=0) {
      const length=distance(a,b);
      if(length<1e-9){skip++;return;}
      if(Math.abs(bulge)<1e-10) return push({a,b,length});
      const d=(1-bulge**2)/(4*bulge);
      const c=[(a[0]+b[0])/2-(b[1]-a[1])*d,(a[1]+b[1])/2+(b[0]-a[0])*d];
      arc(c,distance(c,a),Math.atan2(a[1]-c[1],a[0]-c[0]),4*Math.atan(bulge));
    }
    for(const name of new Set(selected)) for(const {r,type,vertices} of doc.layers.get(name)||[]) {
      shapeCount++;
      if(num(r,210,0)||num(r,220,0)||num(r,230,1)!==1 || num(r,30,0)||num(r,31,0)||num(r,38,0))
        fail('Only flat XY geometry at Z = 0 is supported. Flatten the drawing first.');
      if(type==='LINE') edge(xy(r),xy(r,11));
      else if(type==='CIRCLE') arc(xy(r),num(r,40)*factor,0,TAU,true);
      else if(type==='ARC') {
        const start=radians(num(r,50)), end=radians(num(r,51));
        arc(xy(r),num(r,40)*factor,start,wrap(end-start));
      } else if(type==='LWPOLYLINE'||type==='POLYLINE') {
        const flags=num(r,70,0);
        if(flags&126) fail('Convert 3D or fitted polylines into flat lines and arcs.');
        const points=vertices||[];
        if(!vertices) {
          for(const pair of r) {
            if(pair[0]===10) points.push([pair]);
            else if([20,42].includes(pair[0])&&points.length) points[points.length-1].push(pair);
          }
          if(num(r,90,points.length)!==points.length) fail('Polyline vertex count does not match.');
        }
        if(points.length<2 || points.some(p=>num(p,30,0))) fail('Incomplete or non-planar polyline.');
        for(let i=0;i<points.length-1+(flags&1);i++)
          edge(xy(points[i]),xy(points[(i+1)%points.length]),num(points[i],42,0));
      } else fail('Unsupported '+type.slice(0,35)+' on layer '+name.slice(0,60)+'. Explode blocks and convert curves to lines or arcs. Exclude the layer only if it is not cut.');
    }
    if(!segments.length) fail('Select a layer with cutting paths.');
    // Join only endpoints within 0.01 mm. Crossings inside segments are not joins.
    const grid=new Map(),nodes=[],seen=new Set(),paths=[];
    let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,length=0,circles=0;
    function bound([x,y]) {
      if(!Number.isFinite(x+y)||Math.max(Math.abs(x),Math.abs(y))>1e9) fail('Coordinates out of range. Check units and origin.');
      minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
    }
    function vertex(p) {
      const i=Math.floor(p[0]/tol),j=Math.floor(p[1]/tol);
      for(let x=i-1;x<=i+1;x++) for(let y=j-1;y<=j+1;y++)
        for(const id of grid.get(x+','+y)||[]) if(distance(nodes[id].p,p)<=tol) return id;
      const key=i+','+j,id=nodes.length;
      if(!grid.has(key)) grid.set(key,[]);
      grid.get(key).push(id);
      nodes.push({p,links:[]});return id;
    }
    const pl=p=>p.map(v=>v.toFixed(6)).join(' ');
    for(const e of segments) {
      const {a,b,c,r,t,sweep,closed}=e;
      bound(a);bound(b);length+=e.length;
      let key=[pl(a),pl(b)].sort().join('|'), cmd='M'+pl(a);
      if(c) {
        for(const angle of [0,TAU/4,TAU/2,3*TAU/4])
          if(closed||wrap((angle-t)*Math.sign(sweep))<=Math.abs(sweep)+1e-10) bound(onCircle(c,r,angle));
        const mid=onCircle(c,r,t+sweep/2);
        key+=pl(mid);
        const aa='A'+r+' '+r+' 0 ';
        cmd+=closed?aa+'0 1 '+pl(mid)+aa+'0 1 '+pl(a):aa+(Math.abs(sweep)>Math.PI?1:0)+' '+(sweep>0?1:0)+' '+pl(b);
      } else cmd+='L'+pl(b);
      if(seen.has(key)) fail('Overlapping duplicate paths found. Remove duplicates or deselect the extra layer.');
      seen.add(key);
      paths.push(cmd);
      if(closed) {circles++;continue;}
      const u=vertex(a),v=vertex(b);
      nodes[u].links.push(v);nodes[v].links.push(u);
    }
    let closed=circles,open=0,branched=0,starts=circles;
    for(const root of nodes) {
      if(root.visited) continue;
      const stack=[root];let odds=0,branch=false;
      while(stack.length) {
        const n=stack.pop();
        if(n.visited) continue;
        n.visited=true;
        if(n.links.length>2) branch=true;
        odds+=n.links.length%2;
        for(const id of n.links) if(!nodes[id].visited) stack.push(nodes[id]);
      }
      if(branch) branched++;else if(odds) open++;else closed++;
      starts+=Math.max(1,odds/2);
    }
    return {length,starts,closed,open,branched,minX,minY,width:maxX-minX,height:maxY-minY,
      path:paths.join(' '),segments:segments.length,shapeCount,skip};
  }

  function plan(g,params) {
    const {qty,speed,pierce,delay,thickness,density,edge,starts}=params;
    if(!Number.isSafeInteger(qty)||qty<=0||!Number.isSafeInteger(starts)||starts<0 ||
      ![speed,thickness,density,g.length].every(x=>Number.isFinite(x)&&x>0) ||
      ![pierce,delay,edge,g.width,g.height].every(x=>Number.isFinite(x)&&x>=0))
      fail('Check quantity, dimensions, material and cutting times.');
    const length=qty*g.length, pierces=qty*starts;
    const area=qty*(g.width+2*edge)*(g.height+2*edge)/1e6;
    const kg=area*thickness*density/1000;
    const cut=length/speed, piercing=pierces*pierce/60, travel=delay*qty/60;
    const run=cut+piercing+travel;
    if(![kg,run,area,length,pierces].every(n=>Number.isFinite(n)&&n<1e12)) fail('Calculated values are too large. Check drawing units.');
    return {length,pierces,area,kg,cut,piercing,travel,run};
  }
  return {read,analyze,plan,materials,units,limit};
})();
if(typeof module!=='undefined') module.exports=DXF;
