import Papa from 'papaparse';

export const MAX_BYTES = 5 * 1024 * 1024;
export const MAX_EVENTS = 30000;
export const MAX_ACTIVITIES = 40;
export interface EventRecord {caseId:string; activity:string; time:number; department:string; index:number}
export interface Trace {id:string; events:EventRecord[]; variant:string; duration:number}
export interface Activity {name:string; count:number; cases:number; medianGap:number|null; gaps:number[]; firstPosition:number; rank:number}
export interface Transition {source:string; target:string; count:number; cases:number; medianGap:number; gaps:number[]}
export interface Variant {id:string; steps:string[]; count:number; medianDuration:number; repeated:boolean}
export interface Analysis {events:EventRecord[]; traces:Trace[]; activities:Activity[]; transitions:Transition[]; variants:Variant[]; duration:number; reworkCases:number; bottleneck:Activity|null; start:number; end:number}
export function median(values:number[]):number {if(!values.length)return 0; const sorted=[...values].sort((a,b)=>a-b);const mid=Math.floor(sorted.length/2);return sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;}
const formatHeader=(s:string)=>s.trim().toLowerCase().replace(/^\uFEFF/,'').replace(/[\s-]+/g,'_');
function parseTimestamp(value:string):number {
  if(!/^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})?)?$/.test(value))return NaN;
  const [y,m,d]=value.slice(0,10).split('-').map(Number);
  const check=new Date(Date.UTC(y,m-1,d));
  if(check.getUTCFullYear()!==y||check.getUTCMonth()!==m-1||check.getUTCDate()!==d)return NaN;
  const normalized=value.length===10?value+'T00:00:00Z':value.replace(' ','T')+(/[Z]|[+-]\d{2}:\d{2}$/.test(value)?'':'Z');
  return Date.parse(normalized);
}
export function parseEventLog(text:string):EventRecord[]{
  if(new TextEncoder().encode(text).length>MAX_BYTES)throw Error('CSV exceeds 5 MB.');
  const result=Papa.parse<string[]>(text,{skipEmptyLines:'greedy',preview:MAX_EVENTS+2});
  if(result.errors.length)throw Error('Malformed CSV: '+result.errors[0].message);
  const [header,...rows]=result.data;
  if(!header||!rows.length)throw Error('The CSV is empty.');
  if(rows.length>MAX_EVENTS)throw Error('Maximum 30,000 events.');
  const headers=header.map(formatHeader);
  const pick=(names:string[])=>headers.findIndex(h=>names.includes(h));
  const c=pick(['case_id','case','caseid','case:concept:name']),a=pick(['activity','event','concept:name']),t=pick(['timestamp','time','date_time','time:timestamp']),d=pick(['department','team','resource','org:resource']);
  if(c<0||a<0||t<0)throw Error('Required columns: case_id, activity, timestamp. Department is optional.');
  const activities=new Set<string>();
  const events=rows.map((row,index)=>{
    const caseId=(row[c]??'').trim(),activity=(row[a]??'').trim(),time=parseTimestamp((row[t]??'').trim()),department=(row[d]??'').trim()||'Unassigned';
    if(row.length!==header.length||!caseId||!activity||caseId.length>100||activity.length>80||department.length>80||!Number.isFinite(time))throw Error('Invalid event at CSV row '+(index+2)+'. Check fields and ISO timestamps.');
    activities.add(activity);
    return {caseId,activity,time,department,index};
  });
  if(activities.size>MAX_ACTIVITIES)throw Error('Maximum 40 distinct activities. Filter or aggregate the source log.');
  return events;
}
export function analyze(events:EventRecord[]):Analysis{
  const grouped=new Map<string,EventRecord[]>();
  for(const event of events){const list=grouped.get(event.caseId)??[];list.push(event);grouped.set(event.caseId,list);}
  const traces:Trace[]=[];const activityMap=new Map<string,{count:number;cases:Set<string>;gaps:number[];positions:number[]}>();const edges=new Map<string,{source:string;target:string;count:number;cases:Set<string>;gaps:number[]}>();const variantsMap=new Map<string,{steps:string[];durations:number[];count:number;repeated:boolean}>();
  let reworkCases=0;
  for(const [id,items] of grouped){
    const sorted=[...items].sort((a,b)=>a.time-b.time||a.index-b.index);const steps=sorted.map(e=>e.activity),variant=JSON.stringify(steps),duration=sorted.at(-1)!.time-sorted[0].time,repeated=new Set(steps).size<steps.length;
    traces.push({id,events:sorted,variant,duration}); if(repeated)reworkCases++;
    const v=variantsMap.get(variant)??{steps,durations:[],count:0,repeated};v.count++;v.durations.push(duration);variantsMap.set(variant,v);
    const seen=new Set<string>();
    sorted.forEach((event,i)=>{
      const s=activityMap.get(event.activity)??{count:0,cases:new Set<string>(),gaps:[],positions:[]};s.count++;s.cases.add(id);if(!seen.has(event.activity)){s.positions.push(i);seen.add(event.activity);}
      if(i){const prev=sorted[i-1],gap=event.time-prev.time,key=JSON.stringify([prev.activity,event.activity]);s.gaps.push(gap);const edge=edges.get(key)??{source:prev.activity,target:event.activity,count:0,cases:new Set<string>(),gaps:[]};edge.count++;edge.cases.add(id);edge.gaps.push(gap);edges.set(key,edge);}
      activityMap.set(event.activity,s);
    });
  }
  const activities:Activity[]=[...activityMap].map(([name,s])=>({name,count:s.count,cases:s.cases.size,medianGap:s.gaps.length?median(s.gaps):null,gaps:s.gaps,firstPosition:median(s.positions),rank:0})).sort((a,b)=>a.firstPosition-b.firstPosition||a.name.localeCompare(b.name));activities.forEach((a,i)=>a.rank=i);
  const transitions:Transition[]=[...edges.values()].map(e=>({...e,cases:e.cases.size,medianGap:median(e.gaps)})).sort((a,b)=>b.count-a.count);
  const variants:Variant[]=[...variantsMap].map(([id,v])=>({id,steps:v.steps,count:v.count,medianDuration:median(v.durations),repeated:v.repeated})).sort((a,b)=>b.count-a.count||a.id.localeCompare(b.id));
  const bottleneck=activities.filter(a=>a.medianGap!==null).sort((a,b)=>(b.medianGap??0)-(a.medianGap??0))[0]??null;
  const times=events.map(e=>e.time);
  return {events,traces,activities,transitions,variants,duration:median(traces.map(t=>t.duration)),reworkCases,bottleneck,start:times.length?Math.min(...times):0,end:times.length?Math.max(...times):0};
}
export function filterCases(events:EventRecord[],department:string,variant:string|null):EventRecord[]{
  let preliminary=events;
  if(department!=='All'){const ids=new Set(events.filter(e=>e.department===department).map(e=>e.caseId));preliminary=events.filter(e=>ids.has(e.caseId));}
  if(!variant)return preliminary;const ids=new Set(analyze(preliminary).traces.filter(t=>t.variant===variant).map(t=>t.id));return preliminary.filter(e=>ids.has(e.caseId));
}
export function replayAt(events:EventRecord[],progress:number):{events:EventRecord[];cutoff:number}{
  if(!events.length)return {events:[],cutoff:0};
  const times=events.map(e=>e.time);const start=Math.min(...times),end=Math.max(...times);const cutoff=start+(end-start)*Math.max(0,Math.min(1,progress));return {events:events.filter(e=>e.time<=cutoff),cutoff};
}
export function demoEvents():EventRecord[]{
  const events:EventRecord[]=[];const names=['Request created','Approval','Purchase order','Goods received','Invoice matched','Payment sent'];const base=Date.UTC(2025,0,1);const hour=3600000;
  for(let i=0;i<1240;i++){
    const steps=i%100<68?names:i%100<90?[...names.slice(0,5),...names.slice(2)]:[names[0],names[1],names[1],...names.slice(2)];
    let time=base+(i%29)*24*hour+(i%13)*hour;
    const department=['Procurement','Operations','Quality'][i%3];
    for(let j=0;j<steps.length;j++){if(j>0)time+=hour*(steps[j]==='Approval'?12+(i%14):steps[j]==='Goods received'?6+i%6:2+(i*3+j)%7);events.push({caseId:'P-'+String(i+1).padStart(4,'0'),activity:steps[j],time,department,index:events.length});}
  }
  return events;
}
export function duration(ms:number|null):string{if(ms===null)return '—';const h=ms/3600000;return h>=48?(h/24).toFixed(1)+' d':h>=1?h.toFixed(1)+' h':(h*60).toFixed(1)+' min';}
export function toCSV(events:EventRecord[]):string{return Papa.unparse(events.map(e=>({case_id:e.caseId,activity:e.activity,timestamp:new Date(e.time).toISOString(),department:e.department})),{escapeFormulae:true});}
export function exportSummary(a:Analysis):string{return JSON.stringify({cases:a.traces.length,events:a.events.length,activities:a.activities.map(({gaps,...s})=>s),transitions:a.transitions.map(({gaps,...s})=>s),variants:a.variants,reworkCases:a.reworkCases,medianDurationMs:a.duration,metricNote:'Elapsed time between recorded events; not measured waiting time.'},null,2);}
