'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const D=require('./dxf');
const {calculate}=require('./estimate');
const sample=D.read(fs.readFileSync(path.join(__dirname,'mounting-plate.dxf'),'utf8'));
const g=D.analyze(sample,sample.unit);
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,actual+' vs '+expected);
const asFile=entities=>[0,'SECTION',2,'ENTITIES',...entities,0,'ENDSEC',0,'EOF'].join('\r\n');
const measure=(entities,unit='4')=>D.analyze(D.read(asFile(entities)),unit);
const line=(x,y,X,Y)=>[0,'LINE',10,x,20,y,11,X,21,Y];
const circle=(x,y,r)=>[0,'CIRCLE',10,x,20,y,40,r];
const settings={qty:10,speed:2000,pierce:0.5,delay:2,edge:2,density:7930,thickness:3,starts:6};

test('rounded plate has four R10 corners, a Ø40 opening and four Ø8 holes',()=>{
  assert.equal(sample.unit,'4');
  near(g.width,120);near(g.height,80);
  near(g.length,320+(20+40+32)*Math.PI);
  assert.deepEqual([g.starts,g.closed,g.open,g.branched],[6,6,0,0]);
  near(D.analyze(sample,'4',['Outline']).length,320+20*Math.PI);
  near(D.analyze(sample,'4',['Holes']).length,72*Math.PI);
  assert.throws(()=>D.analyze(sample,'4',[]),/Select a layer/);
});
test('unlabeled files require an explicit unit and convert to mm',()=>{
  const doc=D.read(asFile(line(0,0,3,4)));
  assert.equal(doc.unit,'');
  assert.throws(()=>D.analyze(doc,doc.unit),/Choose/);
  for(const [unit,mm] of [[1,127],[2,1524],[4,5],[5,50],[6,5000]]) near(D.analyze(doc,unit).length,mm);
});
test('inch rectangle assembled from unordered edges closes once',()=>{
  const r=measure([...line(2,1,0,1),...line(0,0,0,1),...line(0,0,2,0),...line(2,0,2,1)],1);
  near(r.length,152.4);near(r.width,50.8);near(r.height,25.4);
  assert.deepEqual([r.starts,r.closed],[1,1]);
});
test('circle bounds include negative coordinates',()=>{
  const c=measure(circle(-10,1,5));
  near(c.minX,-15);near(c.minY,-4);near(c.width,10);near(c.height,10);near(c.length,10*Math.PI);
});
test('counterclockwise arc through 0 degrees uses exact extrema',()=>{
  const a=measure([0,'ARC',10,0,20,0,40,10,50,315,51,45]);
  near(a.length,5*Math.PI);near(a.width,10-5*Math.SQRT2);near(a.height,10*Math.SQRT2);
  assert.equal(a.open,1);
});
test('both signs of a bulge and a major circular segment',()=>{
  const curve=b=>measure([0,'LWPOLYLINE',90,2,10,0,20,0,42,b,10,10,20,0]);
  for(const b of [-1,1]) {
    const c=curve(b);near(c.length,5*Math.PI);near(c.height,5);near(c.minY,b>0?-5:0);
  }
  near(curve(Math.tan(3*Math.PI/8)).length,5*Math.SQRT2*1.5*Math.PI);
});
test('classic closed POLYLINE with a curved edge',()=>{
  const c=measure([0,'POLYLINE',70,1,0,'VERTEX',10,0,20,0,42,-1,0,'VERTEX',10,10,20,0,0,'SEQEND']);
  near(c.length,10+5*Math.PI);assert.equal(c.closed,1);
});
test('within 0.01 mm endpoints join and larger gaps are separate',()=>{
  for(const [gap,n] of [[0.009,1],[0.011,2]]) {
    const p=measure([...line(0,0,1,0),...line(1+gap,0,2,0)]);
    assert.deepEqual([p.starts,p.open],[n,n]);
  }
});
test('branches and interior crossings are distinguished',()=>{
  const b=measure([...line(0,0,1,0),...line(1,0,2,0),...line(1,0,1,1)]);
  assert.deepEqual([b.branched,b.starts],[1,2]);
  const c=measure([...line(-1,0,1,0),...line(0,1,0,-1)]);
  assert.deepEqual([c.branched,c.open],[0,2]);
});
test('reversed duplicate line and repeated circle are rejected',()=>{
  assert.throws(()=>measure([...line(0,0,10,1),...line(10,1,0,0)]),/duplicate/);
  assert.throws(()=>measure([...circle(0,0,1),...circle(0,0,1)]),/duplicate/);
});
test('skip annotations and paper space, block unsupported cut layers',()=>{
  const doc=D.read(asFile([...line(0,0,3,4),8,'Cut',0,'TEXT',1,'Hello',0,'HATCH',...circle(0,0,5),67,1,0,'SPLINE',8,'Guide']));
  assert.equal(doc.ignored,3);
  assert.throws(()=>D.analyze(doc,'4'),/SPLINE/);
  near(D.analyze(doc,'4',['Cut']).length,5);
  assert.throws(()=>measure([0,'INSERT',2,'part']),/INSERT/);
});
test('invalid or 3D geometry cannot produce a quote',()=>{
  for(const bad of [circle(0,0,-5),line(0,0,'oops',5),[...line(1,1,2,2),31,5],
    [...circle(2,3,1),230,-1],[0,'POLYLINE',0,'VERTEX',10,0,20,0],[0,'LWPOLYLINE',90,3,10,0,20,0,10,5,20,5]])
    assert.throws(()=>measure(bad));
});
test('reject binary, truncated and oversized files',()=>{
  for(const input of ['AutoCAD Binary DXF','a\0b','0\nSECTION\n2\nENTITIES\n0\nEOF',asFile(circle(0,0,5)).slice(0,-3),'x'.repeat(D.limit+1)])
    assert.throws(()=>D.read(input));
});
test('time for 10 parts includes starts, moves and one allowance on each side',()=>{
  const p=D.plan(g,settings);
  near(p.length,10*(320+92*Math.PI));near(p.pierces,60);
  near(p.cut,p.length/2000);near(p.piercing,0.5);near(p.travel,1/3);
  near(p.run,3.878465953984639);near(p.area,0.10416);near(p.kg,2.4779664);
  near(D.plan(g,{...settings,starts:0}).run,p.run-0.5);
});
test('bad values are rejected before pricing',()=>{
  for(const patch of [{qty:0},{qty:1.5},{speed:0},{pierce:-1},{density:Infinity},{starts:-1},{delay:NaN},{edge:-0.1},{thickness:0}])
    assert.throws(()=>D.plan(g,{...settings,...patch}));
});
test('drawing batch enters the pricing engine once, with setup and markup',()=>{
  const p=D.plan(g,settings);
  const job={mode:'workshop',material:'weight',currency:'NPR',unit:'kg',pieces:10,setup:15,run:p.run.toFixed(8),
    kg:p.kg.toFixed(8),priceKg:300,machine:800,labor:200,power:10,energy:12,gas:180,extras:100,markup:20,overhead:10,tax:0};
  const result=calculate(job);
  assert.equal(result.cost,1295.17);assert.equal(result.total,1554.20);
  assert.equal(calculate({...job,material:'customer'}).total,572.92);
});
