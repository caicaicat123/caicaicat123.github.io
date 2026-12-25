// Derive sitemap modification dates from committed content, never the build
// clock (Pages rebuilds every ten minutes to update the live status snapshot).
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const cache = new Map();
export const newestDate = (...dates) => dates.filter(d => d && Number.isFinite(Date.parse(d))).sort((a,b)=>Date.parse(b)-Date.parse(a))[0];

function git(args) {
  try { return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore','pipe','ignore'], maxBuffer: 16 * 1024 * 1024 }).trimEnd(); }
  catch { return ''; }
}

function committedDate(files) {
  const paths = [...new Set(files)].sort();
  if (!paths.length) return undefined;
  const key = paths.join('\n');
  if (!cache.has(key)) {
    const date = git(['log','-1','--format=%cI','--',...paths]);
    cache.set(key, Number.isFinite(Date.parse(date)) ? new Date(date).toISOString() : undefined);
  }
  return cache.get(key);
}

// Follow local content/component imports; skip purely visual styles and live
// generated status data. These are not a signal of editorial freshness.
function dependencies(file, seen = new Set()) {
  if (seen.has(file) || !/\.(astro|[cm]?[jt]sx?|mdx?|json)$/.test(file)) return seen;
  const abs = join(root,file);
  if (!existsSync(abs) || !statSync(abs).isFile()) return seen;
  seen.add(file);
  const relativeImports = readFileSync(abs,'utf8').matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)['"]([.]{1,2}\/[^'"]+)['"]/g);
  for (const [, name] of relativeImports) {
    const base = resolve(dirname(abs),name);
    if (!base.startsWith(root)) continue;
    const candidate = [base, ...['.astro','.ts','.tsx','.js','.mjs','.json','.md','.mdx'].map(ext=>base+ext)].find(p=>existsSync(p)&&statSync(p).isFile());
    if (candidate) dependencies(relative(root,candidate),seen);
  }
  return seen;
}

export function pageLastmod(route, editorialDate) {
  const path = route.replace(/^\/+|\/+$/g,'');
  const prefix = 'src/pages/';
  const candidates = path ? [prefix+path+'.astro',prefix+path+'/index.astro'] : [prefix+'index.astro'];
  if (path.startsWith('blog/category/')) candidates.push(prefix+'blog/category/[slug].astro');
  else if (path.startsWith('blog/')) candidates.push(prefix+'blog/[...slug].astro','src/content/blog/'+path.slice(5)+'.md','src/content/blog/'+path.slice(5)+'.mdx');
  if (path.startsWith('security/advisories/')) candidates.push(prefix+'security/advisories/[slug].astro');
  const sources = new Set();
  for (const file of candidates) dependencies(file,sources);
  if (!sources.size) return editorialDate;
  if (path === '' || path === 'blog' || path.startsWith('blog/category/')) sources.add('src/content/blog');
  return newestDate(editorialDate,committedDate([...sources]));
}

// Record the last committed change to each actual translation string, so an
// unrelated dictionary update doesn't refresh every localized URL.
export function translationLastmods(lang) {
  const result = new Map();
  let timestamp;
  for (const line of git(['blame','--line-porcelain','--','i18n/'+lang+'.json']).split('\n')) {
    if (line.startsWith('committer-time ')) timestamp = Number(line.slice(15));
    else if (line.startsWith('\t')) {
      const key = /^\s*("(?:[^"\\]|\\.)*")\s*:/.exec(line.slice(1))?.[1];
      if (key && Number.isFinite(timestamp)) {
        try { result.set(JSON.parse(key),new Date(timestamp*1000).toISOString()); } catch {}
      }
      timestamp = undefined;
    }
  }
  return result;
}
