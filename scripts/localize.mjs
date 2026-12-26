/** Build-time localization, no runtime translator, no third-party requests. */
import { newestDate, translationLastmods } from './sitemap-lastmod.mjs';
import fs from 'node:fs';import path from 'node:path';import {parse,serialize,parseFragment} from 'parse5';
const dist='dist',origin='https://nwbbs.cn',codes={'zh-CN':'','zh-Hant':'zh-hant',en:'en',ja:'ja',ko:'ko'};
const hcode={'zh-CN':'zh_CN','zh-Hant':'zh_TW',en:'en_US',ja:'ja_JP',ko:'ko_KR'};
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const whitespaceKey = s => s.replace(/\s+/gu, '');
const dictionaries=Object.fromEntries(Object.keys(codes).map(l=>[l,JSON.parse(fs.readFileSync('i18n/'+l+'.json','utf8'))]));
const whitespaceKeys = Object.fromEntries(Object.entries(dictionaries).map(([lang, dict]) => {
 const lookup = new Map(); for (const key of Object.keys(dict)) { const norm = whitespaceKey(key); if (lookup.has(norm)) { const prev = lookup.get(norm); if (prev !== null && dict[prev] !== dict[key]) lookup.set(norm, null); } else lookup.set(norm, key); } return [lang, lookup];
}));
function htmlFiles(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(ent=>{if(dir===dist&&Object.values(codes).includes(ent.name))return [];let f=path.join(dir,ent.name);return ent.isDirectory()?htmlFiles(f):/\.html$/.test(f)?[f]:[];});}
const sources=htmlFiles(dist).map(f=>({f,txt:fs.readFileSync(f,'utf8'),route:('/'+path.relative(dist,f)).replace(/index\.html$/,'')}));
const routes=new Set(sources.map(s=>s.route)),missing=new Set(); const pref=(lang,route)=>(codes[lang]?'/'+codes[lang]:'')+route;
const translationDates=Object.fromEntries(Object.keys(codes).map(lang=>[lang,translationLastmods(lang)]));
const routeDates=new Map();let activeRoute;
function noteTranslation(lang,key){const id=lang+'\t'+activeRoute;const date=newestDate(routeDates.get(id),translationDates[lang].get(key));if(date)routeDates.set(id,date);}
function tr(s,lang){const k=s.trim();if(!k)return s;
 if(lang==='zh-CN'){if(!own(dictionaries[lang],k))return s;noteTranslation(lang,k);return s.replace(k,()=>dictionaries[lang][k]);}
 if(k==='，')return lang==='en'?' ':lang==='zh-Hant'?s:'';if(!/[\u3400-\u9fff]/u.test(k))return s;
 const d=dictionaries[lang];
 if(k.includes(' - ')){const parts=k.split(' - ');if(parts.every(p=>own(d,p))){parts.forEach(p=>noteTranslation(lang,p));return s.replace(k,()=>parts.map(p=>d[p]).join(' · '));}}
 if(/^开发记录\s+\d{4}-\d\d-\d\d$/.test(k)){noteTranslation(lang,'开发记录');return d['开发记录']+' '+k.slice(-10);}
 const key=own(d,k)?k:whitespaceKeys[lang].get(whitespaceKey(k));if(!key){missing.add(lang+'\t'+k);return s;}noteTranslation(lang,key);return s.replace(k,()=>d[key]);}
function localHref(href,lang,route){
 if(href?.startsWith('mailto:')&&href.includes('?')){
  // Keep recipient, headers and the destination unchanged; localize only the subject/body text.
  const [recipient, query] = href.split(/\?(.*)/s);
  const args = query.split('&').map(p=>{
   const m=/^(subject|body)=(.*)$/i.exec(p);if(!m)return p;
   let decoded;try{decoded=decodeURIComponent(m[2]);}catch{return p;}
   const next=tr(decoded,lang);return next===decoded?p:m[1]+'='+encodeURIComponent(next);
  });
  return recipient+'?'+args.join('&');
 }
 if(!href||href[0]==='#'||href[0]==='?'||/^(mailto:|tel:|javascript:)/i.test(href))return href;
 let u;try{u=new URL(href,origin+route)}catch{return href}
 if(u.origin!==origin)return href;let dest=u.pathname;if(!routes.has(dest)&&routes.has(dest+'/'))dest+='/';if(!routes.has(dest))return href;
 return (/^https?:\/\//i.test(href)?origin:'')+pref(lang,dest)+u.search+u.hash;
}
const get=(n,k)=>n.attrs?.find(a=>a.name===k)?.value;
function set(n,k,v){let a=n.attrs.find(a=>a.name===k);if(a)a.value=v;else n.attrs.push({name:k,value:v});}
function structured(value,lang,route){if(typeof value==='string'){if(/^https?:/.test(value))return localHref(value,lang,route);if(/^zh(-CN)?$/i.test(value))return lang;return tr(value,lang);}
 if(Array.isArray(value))return value.map(v=>structured(v,lang,route));if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,structured(v,lang,route)]));return value;}
for(const {f,txt,route} of sources){activeRoute=route;for(const lang of Object.keys(codes)){
 const tree=parse(txt,{scriptingEnabled:false});function walk(n,skip=false){
 if(n.nodeName==='#text'){if(!skip)n.value=tr(n.value,lang);return;}
 if(!n.tagName){n.childNodes?.forEach(c=>walk(c,skip));return;}
 const tag=n.tagName; if(tag==='html')set(n,'lang',lang);
 if(tag==='head'){
 if(route!=='/404.html'&&route!=='/404/'){
 const extra=Object.keys(codes).map(code=>'<link rel="alternate" hreflang="'+code+'" href="'+origin+pref(code,route)+'">').join('')+'<link rel="alternate" hreflang="x-default" href="'+origin+route+'">';
 const alts=parseFragment(extra).childNodes;for(const a of alts){a.parentNode=n;n.childNodes.push(a);}
 }
 if(route==='/'&&lang==='zh-CN'){const boot=parseFragment('<script>(function(){try{var p={"en":"en","ja":"ja","ko":"ko","zh-Hant":"zh-hant"}[localStorage.getItem("nwn-language")];if(p&&location.pathname==="/")location.replace("/"+p+"/"+location.search+location.hash)}catch(e){}})()</script>').childNodes[0];boot.parentNode=n;n.childNodes.unshift(boot);}
 }
 if(tag==='script'){if(get(n,'type')==='application/ld+json'&&n.childNodes.length){let ch=n.childNodes[0];ch.value=JSON.stringify(structured(JSON.parse(ch.value),lang,route)).replaceAll('<','\\u003c');}return;}
 if(tag==='style')return;
 skip=skip||['code','pre','kbd','samp'].includes(tag)||get(n,'translate')==='no';
 if(get(n,'data-lang-choice')){set(n,'href',pref(get(n,'data-lang-choice'),route));if(get(n,'data-lang-choice')===lang)set(n,'aria-current','true');}
 else if(tag==='a'&&get(n,'href'))set(n,'href',localHref(get(n,'href'),lang,route));
 if(tag==='link'&&get(n,'rel')==='canonical')set(n,'href',localHref(get(n,'href'),lang,route));
 if(tag==='meta'){
 const v=get(n,'content')??'',k=get(n,'property')||get(n,'name')||'';
 if(get(n,'http-equiv')?.toLowerCase()==='refresh')set(n,'content',v.replace(/(url\s*=\s*)(.*)$/i,(_,pre,link)=>pre+localHref(link,lang,route)));
 else if(k==='og:locale')set(n,'content',hcode[lang]);else if(k==='og:url')set(n,'content',origin+pref(lang,route));else if(!skip&&v)set(n,'content',tr(v,lang));}
 if(!skip)for(const a of n.attrs){if(['title','alt','aria-label','placeholder','aria-description'].includes(a.name))a.value=tr(a.value,lang);}
 n.childNodes?.forEach(c=>walk(c,skip));
 if(codes[lang]&&get(n,'id')==='advisory-title'){
  n.childNodes=[{nodeName:'#text',value:tr('关于 yxzx.online 安全事件的公开说明',lang),parentNode:n}];
 }
 if(lang==='en'&&!skip&&['p','li','dd','dt','h1','h2','h3','h4','button','td','th','summary','small','blockquote','figcaption'].includes(tag)){
  function edge(x,last){if(!x)return '';if(x.nodeName==='#text')return x.value??'';if(['svg','br','img'].includes(x.tagName))return '';const nodes=(last?[...x.childNodes||[]].reverse():x.childNodes||[]);return nodes.map(y=>edge(y,last)).find(Boolean)||'';}
  const xs=n.childNodes||[];for(let i=xs.length-1;i>=1;i--){const l=edge(xs[i-1],true),r=edge(xs[i],false);if(/[a-z0-9)]$/i.test(l)&&/^[a-z0-9(]/i.test(r)&&(xs[i-1].nodeName!=='#text'||xs[i].nodeName!=='#text'))xs.splice(i,0,{nodeName:'#text',value:' ',parentNode:n});}
 }
}
 walk(tree);const out=path.join(dist,codes[lang],path.relative(dist,f));fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,serialize(tree,{scriptingEnabled:false}));
}}
if(missing.size){console.warn('Unmapped strings:',missing.size,[...missing].slice(0,12));fs.writeFileSync('i18n-missing.json',JSON.stringify([...missing],null,2));process.exitCode=1;}else if(fs.existsSync('i18n-missing.json'))fs.unlinkSync('i18n-missing.json');
console.log('Localized '+sources.length+' HTML routes × '+Object.keys(codes).length+' locales.');

// Retain existing sitemap exclusions. A localized page's lastmod includes
// only translation strings actually used on that page.
const sitemapDates = new Map();
for (const file of fs.readdirSync(dist).filter(n => /^sitemap-\d+\.xml$/.test(n))) {
 const at = path.join(dist, file);
 const xml = fs.readFileSync(at,'utf8');
 const extended = xml.replace(/<url>[^]*?<\/url>/g, item => {
  const location = item.match(/<loc>([^<]+)<\/loc>/)?.[1];
  if (!location?.startsWith(origin + '/')) return item;
  const route = location.slice(origin.length);
  if (!routes.has(route)) return item;
  const baseDate = item.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1];
  return Object.keys(codes).map(lang => {
   let entry = item.replace('<loc>'+location+'</loc>', '<loc>'+origin+pref(lang,route)+'</loc>');
   const date = newestDate(baseDate,routeDates.get(lang+'\t'+route));
   if (date) {
    entry = entry.replace(/<lastmod>[^<]*<\/lastmod>/,'').replace('</url>','<lastmod>'+date+'</lastmod></url>');
    sitemapDates.set(file,newestDate(sitemapDates.get(file),date));
   }
   return entry;
  }).join('');
 });
 fs.writeFileSync(at, extended);
}
const indexFile = path.join(dist,'sitemap-index.xml');
if (fs.existsSync(indexFile)) {
 const index = fs.readFileSync(indexFile,'utf8').replace(/<sitemap>[^]*?<\/sitemap>/g,entry=>{
  const loc = entry.match(/<loc>([^<]+)<\/loc>/)?.[1];
  const date = loc && sitemapDates.get(loc.split('/').pop());
  return date ? entry.replace(/<lastmod>[^<]*<\/lastmod>/,'').replace('</sitemap>','<lastmod>'+date+'</lastmod></sitemap>') : entry;
 });
 fs.writeFileSync(indexFile,index);
}
