import {useEffect,useMemo,useRef,useState} from 'react';
import {ReactFlow,Background,Controls,Handle,Position,MarkerType, type Node, type Edge, type NodeProps, type ReactFlowInstance} from '@xyflow/react';
import {Activity as ActivityIcon,ArrowDownToLine,ArrowLeftRight,Boxes,Check,ChevronDown,Clock3,Database,FileSpreadsheet,FolderOpen,GitBranch,Layers3,Maximize2,Moon,Pause,Play,RotateCcw,Search,ShieldCheck,Sun,TriangleAlert,Users,Workflow,X} from 'lucide-react';
import {analyze,demoEvents,duration,exportSummary,filterCases,MAX_BYTES,parseEventLog,replayAt,toCSV,type Activity,type Analysis,type EventRecord} from './mining';

type ProcessNodeData={name:string;cases:number;totalCases:number;count:number;visible:number;gap:number|null;bottleneck:boolean;highlight:boolean};
type ProcessNode=Node<ProcessNodeData,'process'>;
function ProcessCard({data,selected}:NodeProps<ProcessNode>){
  return <div className={'process-node '+(data.bottleneck?'bottleneck ':'')+(selected?'selected':'')+(data.highlight?' replay-active':'')}>
    <Handle type="target" position={Position.Left} id="in" />
    <Handle type="source" position={Position.Right} id="out" />
    <Handle type="target" position={Position.Bottom} id="back-in" style={{left:'35%'}}/>
    <Handle type="source" position={Position.Bottom} id="back-out" style={{left:'65%'}}/>
    <div className="node-top"><span className="node-icon">{data.bottleneck?<TriangleAlert size={19}/>:<Workflow size={19}/>}</span>{data.bottleneck&&<span className="node-flag">BOTTLENECK</span>}</div>
    <div className="node-name">{data.name}</div>
    <div className="node-gap"><Clock3 size={12}/>{duration(data.gap)}</div>
    <div className="node-foot"><div><strong>{data.visible.toLocaleString()}</strong><small> / {data.count.toLocaleString()} events</small></div><div className="node-bar"><span style={{width:Math.min(100,data.totalCases?data.cases/data.totalCases*100:0)+'%'}}/></div></div>
  </div>
}
const nodeTypes={process:ProcessCard};
const iconSize=17;
const pct=(x:number,y:number)=>y?Math.round(100*x/y):0;
function download(name:string,data:string,type:string){const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function Mosaic(){return <img className="brand-logo" src={new URL("../assets/logo.png",import.meta.url).href} alt="" aria-hidden="true"/>}
function Metric({icon,label,value,detail}:{icon:React.ReactNode;label:string;value:string;detail?:string}){return <div className="metric"><span className="metric-icon">{icon}</span><div><span className="metric-label">{label}</span><strong>{value}</strong>{detail&&<small>{detail}</small>}</div></div>}
function Histogram({values}:{values:number[]}){
  if(!values.length)return <p className="muted">No previous event for this activity.</p>;
  const max=Math.max(...values,3600000), bins=Array.from({length:8},()=>0);for(const v of values)bins[Math.min(7,Math.floor(v/max*8))]++;
  const highest=Math.max(...bins,1);
  return <div className="histogram"><div className="hist-bars">{bins.map((n,i)=><div key={i} title={n+' events'} style={{height:Math.max(n?5:0,n/highest*100)+'%'}}/>)}</div><div className="hist-axis"><span>0</span><span>{duration(max/2)}</span><span>{duration(max)}</span></div></div>
}
function Inspector({activity,analysis,onClose}:{activity:Activity|undefined;analysis:Analysis;onClose:()=>void}){
  if(!activity)return <aside className="inspector"><div className="panel-title"><Search size={16}/> Activity inspector</div><div className="empty"><Workflow size={30}/><p>Select an activity on the map to inspect its performance.</p></div></aside>;
  const bottleneck=activity.name===analysis.bottleneck?.name;
  const incoming=analysis.transitions.filter(e=>e.target===activity.name).sort((a,b)=>b.medianGap-a.medianGap);
  return <aside className="inspector"><div className="panel-title"><TriangleAlert size={16} className={bottleneck?'amber':''}/> Activity inspector<button className="icon-btn push" onClick={onClose} aria-label="Close activity inspector"><X size={16}/></button></div>
    <div className="inspector-body"><div className={'activity-heading '+(bottleneck?'warn':'')}><div className="activity-icon">{bottleneck?<TriangleAlert/>:<Workflow/>}</div><div><small>{bottleneck?'Largest median incoming gap':'Selected activity'}</small><h2>{activity.name}</h2></div></div>
    <div className="inspector-metrics"><div><span>Median incoming gap</span><strong>{duration(activity.medianGap)}</strong></div><div><span>Cases reaching activity</span><strong>{pct(activity.cases,analysis.traces.length)}%</strong></div></div>
    <h3>Elapsed-time distribution</h3><Histogram values={activity.gaps}/>
    <div className="section-rule"/><h3>Incoming transitions</h3>
    {incoming.length?incoming.map(e=><div className="transition-row" key={e.source}><div><span>{e.source}</span><small>{e.count} transitions</small></div><strong>{duration(e.medianGap)}</strong></div>):<p className="muted">Start activity; no incoming transitions.</p>}
    {bottleneck&&<div className="recommendation"><div><TriangleAlert size={16}/> Investigate this interval</div><p>Compare the preceding events, handoffs and case context. Recorded timestamps measure elapsed time, not necessarily queue time.</p></div>}
    </div></aside>
}
function App(){
 const [theme,setTheme]=useState<'dark'|'light'>(()=>{try{return localStorage.getItem('zellijprocess-theme')==='light'?'light':'dark'}catch{return 'dark'}});
 const [events,setEvents]=useState<EventRecord[]>(()=>demoEvents());const [dataset,setDataset]=useState('Purchase-to-pay.csv');const [isDemo,setIsDemo]=useState(true);
 const [department,setDepartment]=useState('All');const [variant,setVariant]=useState<string|null>(null);const [selected,setSelected]=useState<string|null>(null);const [progress,setProgress]=useState(1);const [playing,setPlaying]=useState(false);const [speed,setSpeed]=useState(1);const [error,setError]=useState('');const [exportOpen,setExportOpen]=useState(false);const [filtersOpen,setFiltersOpen]=useState(false);
 const [compact,setCompact]=useState(()=>window.innerWidth<=600);
 useEffect(()=>{const update=()=>setCompact(window.innerWidth<=600);window.addEventListener('resize',update);return()=>window.removeEventListener('resize',update)},[]);
 const file=useRef<HTMLInputElement>(null);const flow=useRef<ReactFlowInstance<ProcessNode,Edge>|null>(null);
 useEffect(()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem('zellijprocess-theme',theme)}catch{}},[theme]);
 const departments=useMemo(()=>['All',...new Set(events.map(e=>e.department))],[events]);
 const departmentEvents=useMemo(()=>filterCases(events,department,null),[events,department]);
 const base=useMemo(()=>analyze(departmentEvents),[departmentEvents]);
 const filtered=useMemo(()=>filterCases(departmentEvents,'All',variant),[departmentEvents,variant]);const analysis=useMemo(()=>analyze(filtered),[filtered]);
 const replay=useMemo(()=>replayAt(filtered,progress),[filtered,progress]);const replayCounts=useMemo(()=>{const counts=new Map<string,number>();for(const e of replay.events)counts.set(e.activity,(counts.get(e.activity)??0)+1);return counts},[replay.events]);
 const replayCases=useMemo(()=>new Set(replay.events.map(e=>e.caseId)).size,[replay.events]);
 const inspectorActivity=analysis.activities.find(a=>a.name===selected)??(selected===null?analysis.bottleneck??undefined:undefined);
 const nodes=useMemo<ProcessNode[]>(()=>analysis.activities.map(a=>{
   const count=analysis.activities.length;const cols=compact?Math.min(2,count):count<=7?count:Math.ceil(Math.sqrt(count*1.7));return {id:a.name,type:'process',position:{x:(a.rank%Math.max(1,cols))*205,y:Math.floor(a.rank/Math.max(1,cols))*212+100},data:{name:a.name,cases:a.cases,totalCases:analysis.traces.length,count:a.count,visible:replayCounts.get(a.name)??0,gap:a.medianGap,bottleneck:a.name===analysis.bottleneck?.name,highlight:playing&&(replayCounts.get(a.name)??0)>0},selected:inspectorActivity?.name===a.name,draggable:false,selectable:true};
 }),[analysis,inspectorActivity?.name,replayCounts,playing,compact]);
 const edges=useMemo<Edge[]>(()=>{const rank=new Map(analysis.activities.map(a=>[a.name,a.rank]));const highest=Math.max(...analysis.transitions.map(e=>e.count),1);return analysis.transitions.filter(e=>e.source!==e.target).map(e=>{const back=(rank.get(e.target)??0)<(rank.get(e.source)??0);const color=back?'#edb552':'#23bdb4';return {id:JSON.stringify([e.source,e.target]),source:e.source,target:e.target,sourceHandle:back?'back-out':'out',targetHandle:back?'back-in':'in',type:'smoothstep',label:e.count.toLocaleString(),labelStyle:{fill:color,fontSize:13,fontWeight:700},labelBgStyle:{fill:theme==='dark'?'#0c1829':'#f4f8fa',fillOpacity:1},style:{stroke:color,strokeWidth:1.6+3*e.count/highest,strokeDasharray:back?'7 4':undefined},markerEnd:{type:MarkerType.ArrowClosed,color,width:17,height:17},animated:playing&&((replayCounts.get(e.target)??0)>0)};})},[analysis,theme,playing,replayCounts]);
 useEffect(()=>{if(!playing)return;const id=setInterval(()=>setProgress(p=>Math.min(1,p+0.006*speed)),80);return()=>clearInterval(id)},[playing,speed]);
 useEffect(()=>{if(progress>=1&&playing)setPlaying(false)},[progress,playing]);
 useEffect(()=>{const id=setTimeout(()=>flow.current?.fitView({padding:.15,duration:150,maxZoom:1.15}),100);return()=>clearTimeout(id)},[analysis.activities.map(a=>a.name).join('|'),compact]);
 function resetReplay(){setProgress(1);setPlaying(false)}
 function resetDataset(newEvents:EventRecord[],name:string,demo:boolean){setEvents(newEvents);setDataset(name);setIsDemo(demo);setDepartment('All');setVariant(null);setSelected(null);resetReplay();setError('');}
 async function importFile(e:React.ChangeEvent<HTMLInputElement>){const selectedFile=e.target.files?.[0];e.target.value='';if(!selectedFile)return;try{if(selectedFile.size>MAX_BYTES)throw Error('CSV exceeds 5 MB.');if(!selectedFile.name.toLowerCase().endsWith('.csv'))throw Error('Select a .csv file.');resetDataset(parseEventLog(await selectedFile.text()),selectedFile.name,false)}catch(err){setError(err instanceof Error?err.message:'Unable to import file.');}}
 function play(){if(playing){setPlaying(false);return}if(progress>=1)setProgress(0);setPlaying(true)}
 function chooseVariant(v:string|null){setVariant(v);setSelected(null);resetReplay()}
 const rework=pct(analysis.reworkCases,analysis.traces.length);
 const totalLoops=analysis.transitions.filter(e=>e.source===e.target).reduce((s,e)=>s+e.count,0);
 return <div className="app">
   <header className="topbar"><div className="brand" aria-label="ZellijProcess"><Mosaic/><span>Zellij<span>Process</span></span></div><span className="product-label">Process mining workbench</span><div className="top-actions">
     <input aria-label="Upload event log" ref={file} type="file" accept=".csv,text/csv" className="file-input" onChange={importFile}/>
     <button className="primary" onClick={()=>file.current?.click()}><FolderOpen size={iconSize}/><span>Import event log</span></button>
     <button className="outline top-replay" onClick={play}>{playing?<Pause size={iconSize}/>:<Play size={iconSize}/>}<span>{playing?'Pause':'Replay'}</span></button>
     <div className="export-wrap"><button className="outline" aria-expanded={exportOpen} onClick={()=>setExportOpen(!exportOpen)}><ArrowDownToLine size={iconSize}/><span>Export</span><ChevronDown size={13}/></button>{exportOpen&&<div className="export-menu"><button onClick={()=>{download('process-analysis.json',exportSummary(analysis),'application/json');setExportOpen(false)}}>Analysis JSON</button><button onClick={()=>{download('event-log.csv',toCSV(filtered),'text/csv');setExportOpen(false)}}>Filtered CSV</button></div>}</div>
     <div className="theme-toggle"><button aria-label="Dark mode" aria-pressed={theme==='dark'} onClick={()=>setTheme('dark')}><Moon size={16}/></button><button aria-label="Light mode" aria-pressed={theme==='light'} onClick={()=>setTheme('light')}><Sun size={17}/></button></div>
   </div></header>
   {error&&<div className="error-banner" role="alert"><TriangleAlert size={17}/>{error}<button className="icon-btn push" aria-label="Dismiss error" onClick={()=>setError('')}><X size={16}/></button></div>}
   <div className="workbench">
     <aside className="sidebar">
       <div className="panel-title"><Database size={16}/> Dataset</div>
       <div className="dataset-card"><FileSpreadsheet size={22}/><div><strong title={dataset}>{dataset}</strong><small>{events.length.toLocaleString()} events · {isDemo?'Synthetic sample':'Local file'}</small></div><Check size={16} className="teal"/></div>
       <button className="text-button" onClick={()=>resetDataset(demoEvents(),'Purchase-to-pay.csv',true)}><RotateCcw size={14}/> Load example log</button>
       <div className="section-rule"/><div className="panel-title filter-heading"><button className="mobile-filter" onClick={()=>setFiltersOpen(!filtersOpen)} aria-expanded={filtersOpen}><span>Filters & variants</span><ChevronDown size={16}/></button><span className="desktop-filter"><GitBranch size={16}/> Filters</span><button className="text-button push" onClick={()=>{setDepartment('All');chooseVariant(null)}}>Reset</button></div>
       <div className={'filters '+(filtersOpen?'expanded':'')}>
       <label className="field-label">Department <select value={department} onChange={e=>{setDepartment(e.target.value);chooseVariant(null)}}>{departments.map(d=><option key={d}>{d}</option>)}</select></label>
       <p className="filter-note">Department selects complete cases containing a matching event.</p>
       <div className="section-rule"/><div className="panel-title"><Layers3 size={16}/> Process variants <span className="pill push">{base.variants.length}</span></div>
       <button className={'variant all '+(variant===null?'active':'')} onClick={()=>chooseVariant(null)}><div className="variant-name"><span className="variant-dot teal-dot"/> All paths</div><strong>{base.traces.length}</strong></button>
       {base.variants.slice(0,20).map((v,i)=><button key={v.id} className={'variant '+(variant===v.id?'active':'')} onClick={()=>chooseVariant(v.id)}><div className="variant-name"><span className={'variant-dot '+(v.repeated?'amber-dot':'teal-dot')}/><div><strong>{'Variant '+String(i+1).padStart(2,'0')}</strong><small>{v.steps.length} steps · {v.repeated?'Repeated activity':'No repeat'} · {v.count} cases</small></div></div><strong>{pct(v.count,base.traces.length)}%</strong></button>)}
       {base.variants.length>20&&<p className="filter-note">Top 20 variants shown.</p>}
       </div>
       <div className="privacy"><ShieldCheck size={15}/><span>Data stays in this browser session.</span></div>
     </aside>
     <main className="main-canvas">
       <div className="canvas-heading"><div><div className="overline"><Workflow size={15}/> DISCOVERED PROCESS</div><h1>{isDemo?'Purchase-to-pay':dataset.replace(/\.csv$/i,'')}</h1></div><button className="icon-btn fit" onClick={()=>flow.current?.fitView({padding:.15,duration:200,maxZoom:1.15})} aria-label="Fit process map"><Maximize2 size={19}/></button></div>
       <div className="metric-strip"><Metric icon={<Users/>} value={analysis.traces.length.toLocaleString()} label="Cases"/><Metric icon={<Boxes/>} value={String(analysis.activities.length)} label="Activities"/><Metric icon={<Clock3/>} value={duration(analysis.duration)} label="Median lead time"/><Metric icon={<ArrowLeftRight/>} value={rework+'%'} label="Repeated activity"/></div>
       <div className="map-wrapper"><div className="map-label"><span><span className="live-dot"/> {variant?'Selected variant':'Complete process'}</span><span className="map-key"><i/> Forward <i className="key-back"/> Return</span></div>
       {nodes.length?<ReactFlow<ProcessNode,Edge> nodes={nodes} edges={edges} nodeTypes={nodeTypes} onInit={instance=>{flow.current=instance}} onNodeClick={(_,node)=>setSelected(node.id)} fitView fitViewOptions={{padding:.15,maxZoom:1.15}} nodesDraggable={false} nodesConnectable={false} elementsSelectable minZoom={.12} maxZoom={2.2} colorMode={theme} proOptions={{hideAttribution:true}}><Background gap={20} size={1.2} color={theme==='dark'?'#29405b':'#c3d3de'}/><Controls showInteractive={false}/></ReactFlow>:<div className="map-empty">No events match these filters.</div>}
       {totalLoops>0&&<div className="map-note">{totalLoops.toLocaleString()} same-activity repeats · included in metrics</div>}
       </div>
       <div className="canvas-footer"><span><ActivityIcon size={15}/> {analysis.events.length.toLocaleString()} events · {analysis.transitions.length} transitions</span><span>Click an activity to inspect · Pan & zoom to explore</span></div>
     </main>
     <Inspector activity={inspectorActivity} analysis={analysis} onClose={()=>setSelected('')}/>
   </div>
   <div className="replay-bar"><div className="replay-controls"><span className="replay-label"><Play size={15}/> Event replay</span><button className="play-btn" onClick={play} aria-label={playing?'Pause replay':'Play replay'}>{playing?<Pause size={19}/>:<Play size={19}/>}</button><button className="icon-btn" onClick={()=>{setPlaying(false);setProgress(0)}} aria-label="Reset replay"><RotateCcw size={17}/></button><select aria-label="Replay speed" value={speed} onChange={e=>setSpeed(Number(e.target.value))}><option value={.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option><option value={4}>4×</option></select></div>
    <div className="timeline"><div className="timeline-meta"><span>{analysis.events.length?new Date(analysis.start).toISOString().slice(0,10):'—'}</span><strong>{analysis.events.length?new Date(replay.cutoff).toISOString().replace('T',' ').slice(0,16)+' UTC':'—'}</strong><span>{analysis.events.length?new Date(analysis.end).toISOString().slice(0,10):'—'}</span></div><input aria-label="Replay position" type="range" min={0} max={1} step=".001" value={progress} onChange={e=>{setPlaying(false);setProgress(Number(e.target.value))}}/></div>
    <div className="replay-count"><span>Cases observed</span><strong>{replayCases.toLocaleString()} <small>/ {analysis.traces.length.toLocaleString()}</small></strong></div>
   </div>
 </div>
}
export default App;
