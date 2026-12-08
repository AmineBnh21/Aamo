import fs from 'fs';
const dec=s=>s.replace(/<br\s*\/?>/g,'\n').replace(/<[^>]+>/g,'').replace(/&#8211;/g,'–').replace(/&#8217;/g,'’').replace(/&#8230;/g,'…').replace(/&#8220;|&#8221;|&laquo;|&raquo;|&#171;|&#187;/g,'"').replace(/&nbsp;|&#160;/g,' ').replace(/&amp;/g,'&').replace(/&#038;/g,'&').replace(/\s+/g,' ').trim();
const pages={'equipement-et-immobilier':0,'conduite-de-projet-et-accompagnement-operationnel':0,'operations-d-amenagement':0,'formation':0};
const out={};
for(const p in pages){
 const s=fs.readFileSync(`homenos-references_${p}.html`,'utf8');
 const title=dec((s.match(/<title>([^<]*)/)||[])[1]||'');
 const art=s.slice(s.indexOf('<article'), s.indexOf('</article>'));
 const cols=art.split(/class="wp-block-column /).slice(1);
 const refs=cols.map(c=>{const g=k=>{const m=c.match(new RegExp(`class="[^"]*${k}-(?:reference|formation)[^"]*"[^>]*>([^]*?)</p>`));return m?dec(m[1]):''};
  const img=(c.match(/<img[^>]*src="([^"]+)"/)||[])[1]||'';
  return {annee:g('annee'),objet:g('objet'),client:g('client'),mission:g('mission'),description:g('description'),credit:g('credit-image'),note:g('specificite'),img};}).filter(r=>r.objet||r.description);
 out[p]={title,count:refs.length,refs};
 if(!refs.length) out[p].raw=dec(art).slice(0,3000);
}
fs.writeFileSync('refs.json',JSON.stringify(out,null,1));
for(const p in out) console.log(p,out[p].title,out[p].count);
