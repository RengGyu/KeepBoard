// 간단 화면 미리보기(합성 자료, 서버 없음). 스크린샷 전용: ?game=catan|ti4|ti4lumped&state=before|after
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/styles.css';import '../../src/lobby-theme.css';import '../../src/ui-polish.css';import '../../src/app-shell.css';
import WorkspaceEntry from '../../src/WorkspaceEntry';
import {api} from '../../src/api';
import fixtures from './fixtures.json';
const q=new URLSearchParams(location.search),game=(q.get('game')??'catan') as 'catan'|'ti4'|'ti4lumped',state=(q.get('state')??'after') as 'before'|'after';
let current:any=structuredClone((fixtures as any)[game][state]);
const a:any=api;
a.analysisJobs=async()=>({jobs:[]});a.recognitionReaders=async()=>({readers:[{kind:'claude-game-observation-v1',available:true}]});
a.session=async()=>current;
a.update=async(_id:string,body:any)=>{const s=current.session;if(body.notes)s.notes={...s.notes,...body.notes};for(const x of body.answers??[])s.assertions.push({id:'u'+Math.random(),field:x.field,ownerId:x.ownerId,status:'accepted',value:x.value});current={...current,session:{...s}};return current;};
function Preview(){
 const [view,setView]=useState(current);
 const mutate=async(task:()=>Promise<any>)=>{const v=await task();if(v?.session){current=v;setView(v);}return v;};
 return <div className="app-shell is-session"><main id="main" className="main-content in-session"><WorkspaceEntry layout="simple" view={view} busy={false} status={{configured:false} as any} mutate={mutate as any} onBack={()=>{}} onNewBoard={()=>{}} setOwnerId={async()=>{}} onToast={()=>{}}/></main></div>;
}
createRoot(document.getElementById('root')!).render(<Preview/>);
