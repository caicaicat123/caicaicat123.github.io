import labels from '../../i18n/live.json';
export function textFor(key:string,...args:unknown[]):string{
 const lang=typeof document==='undefined'?'zh-CN':document.documentElement.lang;
 const map=labels as Record<string,Record<string,string>>;
 return (map[lang]?.[key]??key).replace(/\{(\d+)\}/g,(_,i)=>String(args[Number(i)]??''));
}
