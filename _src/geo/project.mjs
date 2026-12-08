import fs from 'fs';
const R=JSON.parse(fs.readFileSync('geo/regions.json','utf8')), D=JSON.parse(fs.readFileSync('geo/deps.json','utf8')), C=JSON.parse(fs.readFileSync('geo/che.json','utf8'));
function mk(bbox,W){const [x0,y0,x1,y1]=bbox, k=Math.cos(((y0+y1)/2)*Math.PI/180); const s=W/((x1-x0)*k); return {H:Math.round((y1-y0)*s), p:([lon,lat])=>[+((lon-x0)*k*s).toFixed(1), +((y1-lat)*s).toFixed(1)]};}
function path(geom,p){const polys=geom.type==='Polygon'?[geom.coordinates]:geom.coordinates; return polys.map(pl=>pl.map(r=>'M'+r.map(c=>p(c).join(' ')).join('L')+'Z').join('')).join('');}
const coords=(await import('./coords.mjs')).default;
const out={};
// France
{const m=mk([-5.3,41.3,9.7,51.2],1000); out.france={w:1000,h:m.H,regions:R.features.map(f=>({n:f.properties.nom,d:path(f.geometry,m.p)})),che:path(C.features[0].geometry,m.p),pts:Object.fromEntries(Object.entries(coords).filter(e=>e[1]).map(([k,v])=>[k,m.p([v[1],v[0]])]))};}
// AuRA + Genève
{const m=mk([2.0,44.05,7.25,46.65],1000); const aura=['01','03','07','15','26','38','42','43','63','69','73','74']; 
 out.aura={w:1000,h:m.H,deps:D.features.filter(f=>aura.includes(f.properties.code)).map(f=>({c:f.properties.code,n:f.properties.nom,d:path(f.geometry,m.p)})),
 others:D.features.filter(f=>!aura.includes(f.properties.code)&&['21','71','39','58','18','23','19','46','12','48','30','84','04','05','13','83','06','89','25','70','90','87','24','34','11','81','82','2A','2B'].includes(f.properties.code)).map(f=>path(f.geometry,m.p)),
 che:path(C.features[0].geometry,m.p),pts:Object.fromEntries(Object.entries(coords).filter(e=>e[1]&&e[1][0]>44.05&&e[1][0]<46.65&&e[1][1]>2&&e[1][1]<7.25).map(([k,v])=>[k,m.p([v[1],v[0]])]))};}
fs.writeFileSync('geo/map.json',JSON.stringify(out));
console.log(out.france.h,out.aura.h,Object.keys(out.france.pts).length,Object.keys(out.aura.pts).length, (fs.statSync('geo/map.json').size/1024|0)+'KB');
