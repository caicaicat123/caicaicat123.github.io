import fs from 'node:fs';
import path from 'node:path';
import {parse} from 'parse5';
const errors = [];
const root = path.resolve('dist');
const origin = 'https://nwbbs.cn';
const files = dir => fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):[path.join(dir,e.name)]);
const html = files(root).filter(f=>f.endsWith('.html'));
const languages = new Map();
for (const file of html) {
  const rel = path.relative(root,file);
  const url = origin+'/'+rel.replace(/index\.html$/,'');
  const tree = parse(fs.readFileSync(file,'utf8'));
  let canonical, lang, noindex=false, alternate=0;
  const walk = node => {
    const a = Object.fromEntries((node.attrs??[]).map(x=>[x.name,x.value]));
    if(node.tagName==='html')lang=a.lang;
    if(node.tagName==='meta'&&a.name==='robots'&&a.content?.includes('noindex'))noindex=true;
    if(node.tagName==='link'&&a.rel==='canonical')canonical=a.href;
    if(node.tagName==='link'&&a.hreflang)alternate++;
    let ref;
    if(['a','link'].includes(node.tagName))ref=a.href;
    if(['img','script','source','video','audio'].includes(node.tagName))ref=a.src;
    if(ref){try{
      const u = new URL(ref,url);
      if(u.origin===origin){
        const p = path.resolve(root,'.'+decodeURIComponent(u.pathname));
        if(!(p===root||p.startsWith(root+path.sep))||
           !(fs.existsSync(p)&&fs.statSync(p).isFile()||fs.existsSync(path.join(p,'index.html'))))
          errors.push(rel+': missing '+u.pathname);
      }
    }catch{errors.push(rel+': invalid reference '+ref);}}
    node.childNodes?.forEach(walk);
  };
  walk(tree);
  languages.set(lang,(languages.get(lang)??0)+1);
  if(!lang)errors.push(rel+': no language');
  if(rel.endsWith('404.html')){if(canonical||alternate||!noindex)errors.push(rel+': 404 SEO tags incorrect');}
  else if(!noindex&&(!canonical||alternate!==6)) errors.push(rel+': missing canonical or supported-language alternate tags');
}
const sitemapFiles = files(root).filter(f=>/sitemap-\d+\.xml$/.test(f));
const seen = new Set();
for(const file of sitemapFiles){
  const xml=fs.readFileSync(file,'utf8');
  for(const m of xml.matchAll(/<url>[\s\S]*?<loc>(.*?)<\/loc>[\s\S]*?<\/url>/g)){
    const url=m[1], u=new URL(url), p=path.resolve(root,'.'+decodeURIComponent(u.pathname));
    if(seen.has(url))errors.push('duplicate sitemap URL '+url);seen.add(url);
    if(u.origin!==origin||(!fs.existsSync(path.join(p,'index.html'))&&!fs.existsSync(p)))errors.push('missing sitemap URL '+url);
    if(!/<lastmod>[^<]+<\/lastmod>/.test(m[0]))errors.push('missing sitemap lastmod '+url);
  }
}
if(languages.size!==5||new Set(languages.values()).size!==1)errors.push('localized route counts inconsistent');
if(!seen.size)errors.push('missing sitemap');
if(errors.length){console.error(errors.join('\n'));process.exit(1);}
console.log('Verified',html.length,'HTML files',languages.size,'languages,',seen.size,'unique sitemap URLs');
