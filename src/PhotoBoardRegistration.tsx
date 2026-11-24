import {groupedQuestion,groupedDecision} from '../shared/userBoardGroups';
import {useEffect, useRef, useState, type MouseEvent} from 'react';
import {createPortal} from 'react-dom';
import type {BoardAnswerInput, BoardQuestion, UserBoardDecision} from '../shared/userBoardTypes';
import type {GeometryPoint} from '../shared/photoGeometry';
import type {Assertion, Evidence, GamePack} from '../shared/types';
import {componentRecord} from '../shared/componentLinking';
import {GenericPieceArt} from './GenericPieceArt';
import {pieceFaceValues, requestedFaceProperties} from './pieceFaceValues';
import './photo-board-registration.css';

export const BOARD_CORNER_LABELS = ['왼쪽 위', '오른쪽 위', '오른쪽 아래', '왼쪽 아래'] as const;

/** The clickable rectangle is the whole fitted image, never an object-fit letterbox. */
export function fitBoardPhoto(width:number,height:number,imageWidth:number,imageHeight:number) {
  if (![width,height,imageWidth,imageHeight].every(n=>Number.isFinite(n)&&n>0)) return {width:0,height:0};
  const scale=Math.min(width/imageWidth,height/imageHeight);
  return {width:imageWidth*scale,height:imageHeight*scale};
}

export function photoBoardPoint(clientX:number, clientY:number, rect:Pick<DOMRect,'left'|'top'|'width'|'height'>):GeometryPoint|null {
  if (!rect.width || !rect.height) return null;
  const x = (clientX - rect.left) / rect.width, y = (clientY - rect.top) / rect.height;
  return Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x <= 1 && y >= 0 && y <= 1 ? {x,y} : null;
}

export function boardCornerError(points:readonly GeometryPoint[]):string|null {
  if (points.length !== 4) return '기준 그림 순서대로 네 모서리를 짚어 주세요.';
  if (points.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y) || p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1)) return '사진 안의 모서리를 짚어 주세요.';
  const turns = points.map((p,i) => {
    const q = points[(i+1)%4], r = points[(i+2)%4];
    return (q.x-p.x)*(r.y-q.y)-(q.y-p.y)*(r.x-q.x);
  });
  if (turns.some(t => t <= 1e-8)) return '모서리가 겹치거나 순서가 달라요. 왼쪽 위 → 오른쪽 위 → 오른쪽 아래 → 왼쪽 아래 순서로 다시 짚어 주세요.';
  return null;
}

function ReferenceGrid({question}:{question:BoardQuestion}) {
  const {rows,columns} = question.template;
  return <figure className="pbr-reference">
    <svg viewBox="0 0 120 100" role="img" aria-label={`${rows}행 ${columns}열 기준 그림, 왼쪽 위부터 시계 방향 1 2 3 4`}>
      <rect x="21" y="28" width="78" height="58" fill="white" stroke="currentColor"/>
      {Array.from({length:Math.max(0,columns-1)},(_,i) => <path key={`c${i}`} d={`M ${21+78*(i+1)/columns} 28 V86`} stroke="#b6c7cb"/>)}
      {Array.from({length:Math.max(0,rows-1)},(_,i) => <path key={`r${i}`} d={`M21 ${28+58*(i+1)/rows} H99`} stroke="#b6c7cb"/>)}
      {[[21,28],[99,28],[99,86],[21,86]].map(([x,y],i) => <g key={i}>
        <circle cx={x} cy={y} r="10" fill="#16305c"/>
        <text x={x} y={y+5} textAnchor="middle" fill="white" fontSize="15">{i+1}</text>
      </g>)}
      <text x="60" y="12" textAnchor="middle" fontSize="13">기준 그림의 위쪽</text>
    </svg>
    <figcaption>{question.template.reference}</figcaption>
  </figure>;
}

export function registeredBoardMembers(question:BoardQuestion, decision:UserBoardDecision|undefined, assertions:readonly Assertion[], scopeKey:string) {
  if (decision?.status !== 'registered') return [];
  return decision.cells.flatMap(cell => {
    const object = question.objects.find(o => o.ref === cell.ref && o.pieceId === cell.pieceId);
    if (!object) return [];
    const matches = assertions.filter(a => a.status === 'accepted' && (a.ownerId ?? 'public') === scopeKey).flatMap(assertion =>
      (componentRecord(assertion)?.pieces ?? []).filter(piece => {
        const source = piece.spatial?.source;
        const sameSource = source
          ? source.taskId === question.taskId && source.evidenceId === question.evidenceId && source.imageSHA === question.photoSHA && (source.ownerId ?? 'public') === scopeKey
          : piece.evidenceId === question.evidenceId;
        return piece.id === object.pieceId && sameSource;
      }).map(piece => ({assertion,piece})),
    );
    return matches.length === 1 ? [{...matches[0],cell}] : [];
  });
}

export function PhotoBoardRegistration({question,decision,photo,pack,assertions,scopeKey,disabled,autoOpen=true,onAnswer}:{
  question:BoardQuestion; decision?:UserBoardDecision; photo:Evidence; pack:GamePack;
  assertions:readonly Assertion[]; scopeKey:string; disabled:boolean; autoOpen?:boolean;
  onAnswer:(question:BoardQuestion, answer:BoardAnswerInput)=>Promise<void>;
}) {
  const [points,setPoints] = useState<GeometryPoint[]>([]), [editing,setEditing] = useState(false), [dismissed,setDismissed] = useState(false), [pending,setPending] = useState(false), [error,setError] = useState('');
  const inFlight = useRef(false), [loaded,setLoaded] = useState(false);
  const sectionRef=useRef<HTMLElement>(null),stageRef=useRef<HTMLDivElement>(null);
  const [stageSize,setStageSize]=useState({width:0,height:0}),[imageSize,setImageSize]=useState({width:photo.width??0,height:photo.height??0});
  const locked = disabled || pending, active = autoOpen && !decision && !dismissed || editing;
  const fitted=fitBoardPhoto(stageSize.width,stageSize.height,imageSize.width,imageSize.height);
  useEffect(()=>{
    if(!active)return;
    const stage=stageRef.current;if(!stage)return;
    const resize=()=>{const rect=stage.getBoundingClientRect(),style=getComputedStyle(stage);setStageSize({width:rect.width-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)-parseFloat(style.borderLeftWidth)-parseFloat(style.borderRightWidth),height:rect.height-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom)-parseFloat(style.borderTopWidth)-parseFloat(style.borderBottomWidth)});};
    resize();const observer=new ResizeObserver(resize);observer.observe(stage);
    return()=>observer.disconnect();
  },[active]);
  useEffect(()=>{
    if(!active)return;
    const section=sectionRef.current,previous=document.activeElement,overflow=document.body.style.overflow;
    document.body.style.overflow='hidden';section?.focus({preventScroll:true});
    return()=>{document.body.style.overflow=overflow;if(previous instanceof HTMLElement&&previous.isConnected)previous.focus({preventScroll:true});};
  },[active]);
  async function answer(value:BoardAnswerInput) {
    if (disabled || inFlight.current) return;
    inFlight.current = true; setPending(true); setError('');
    try { await onAnswer(question,value); setEditing(false); setPoints([]); }
    catch (reason) { setError(reason instanceof Error ? reason.message : '정합을 저장하지 못했어요.'); }
    finally { inFlight.current = false; setPending(false); }
  }
  function tap(event:MouseEvent<HTMLButtonElement>) {
    if (locked || !loaded || points.length >= 4) return;
    const point = photoBoardPoint(event.clientX,event.clientY,event.currentTarget.getBoundingClientRect());
    if (!point) return;
    const next = [...points,point]; setPoints(next); setError('');
    if (next.length === 4) {
      const issue = boardCornerError(next);
      if (issue) setError(issue); else void answer({action:'register',corners:next});
    }
  }
  const content=<section ref={sectionRef} className={'photo-board-registration'+(active?' pbr-active':'')} role={active?'dialog':undefined} aria-modal={active?true:undefined} tabIndex={active?-1:undefined} aria-label="사진 판 모서리 확인" data-photo-board-question={question.key} data-registration-status={decision?.status ?? 'unanswered'} data-registration-source={decision?.source} onKeyDown={event=>{
    if(!active)return;
    if(event.key==='Escape'&&!pending){event.preventDefault();setPoints([]);setEditing(false);setDismissed(true);setError('');}
    if(event.key==='Tab'){
      const buttons=Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')),first=buttons[0],last=buttons.at(-1);
      if(event.shiftKey&&(document.activeElement===first||document.activeElement===event.currentTarget)){event.preventDefault();last?.focus();}
      else if(!event.shiftKey&&(document.activeElement===last||document.activeElement===event.currentTarget)){event.preventDefault();first?.focus();}
    }
  }}>
    <header><h3>{question.template.label}</h3><span>{decision?.status === 'registered' ? '직접 맞춘 판' : decision?.status === 'skipped' ? '모서리 확인 건너뜀' : '사진의 판 모서리 확인'}</span></header>
    {active ? <>
      <div className="pbr-guidance">
      <ReferenceGrid question={question}/>
      <p className="pbr-instruction" role="status">{pending ? '네 점을 저장하고 있어요…' : points.length < 4 ? `${points.length+1}. ${BOARD_CORNER_LABELS[points.length]} 모서리를 원사진에서 짚어 주세요.` : '모서리 순서를 확인해 주세요.'}</p>
      <p className="small">면·방향이나 네 모서리가 보이지 않으면 건너뛸 수 있어요. 네 번째 점을 짚으면 바로 저장해요.</p>
      {error && <p className="error" role="alert">{error}</p>}
      </div>
      <div ref={stageRef} className="pbr-photo-stage">
      <button type="button" className="pbr-photo" style={{width:fitted.width,height:fitted.height}} disabled={locked || !loaded} aria-label={`원사진에서 ${Math.min(points.length+1,4)}번째 모서리 선택`} onClick={tap}>
        <img ref={image=>{if(image&&(!image.complete||!image.naturalWidth))setLoaded(false);}} src={photo.url} alt="모서리를 선택할 원사진" draggable={false} onLoad={event => {setImageSize({width:event.currentTarget.naturalWidth,height:event.currentTarget.naturalHeight});setLoaded(true);}} onError={() => {setLoaded(false);setError('원사진을 불러오지 못했어요. 다시 열거나 건너뛰어 주세요.');}}/>
        <svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"><polyline points={points.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#e72379" strokeWidth="2" vectorEffect="non-scaling-stroke"/></svg>
        {points.map((point,i) => <span key={i} className="pbr-point" style={{left:`${point.x*100}%`,top:`${point.y*100}%`}}>{i+1}</span>)}
      </button>
      </div>
      <div className="button-row">
        <button type="button" className="button secondary small-button" disabled={locked || !points.length} onClick={() => {setPoints(p => p.slice(0,-1));setError('');}}>한 점 되돌리기</button>
        <button type="button" className="button text small-button" disabled={pending} onClick={() => {setPoints([]);setEditing(false);setDismissed(true);setError('');}}>취소</button>
        <button type="button" className="button text small-button" disabled={locked} onClick={() => void answer({action:'skip'})}>건너뛰기</button>
        {points.length === 4 && !boardCornerError(points) && error && <button type="button" className="button secondary small-button" disabled={locked} onClick={() => void answer({action:'register',corners:points})}>같은 네 점 다시 저장</button>}
      </div>
    </> : <div className="button-row">
      <button type="button" className="button secondary small-button" disabled={locked} onClick={() => {setPoints([]);setEditing(true);setDismissed(false);setError('');}}>{decision?.status === 'registered' ? '모서리 수정' : '모서리 다시 확인'}</button>
      {decision && <button type="button" className="button text small-button" disabled={locked} onClick={() => void answer({action:'clear'})}>{decision.status === 'registered' ? '정합 삭제' : '건너뛰기 취소'}</button>}
    </div>}
    {!active&&error && <p className="error" role="alert">{error}</p>}
    {decision?.status === 'registered' && !active && (groupedQuestion(question) ?
      <div className="pbr-region-drawings" data-registration-board-ref={groupedDecision(decision)?.group.selectedBoardRef??undefined}>{groupedQuestion(question)!.group.regions.map(region=>{
        const child=groupedDecision(decision)?.group.regions.find(d=>d.questionKey===region.question.key);
        return <section key={region.question.key} data-registration-region={region.question.template.id}>
          <h4>{region.question.template.label}</h4>
          {child?.status==='registered'?<RegisteredBoardDrawing question={region.question} decision={child} pack={pack} assertions={assertions} scopeKey={scopeKey}/>:<p className="small">{child?.status==='skipped'?'사진에서 이 영역을 안전하게 맞추지 못했어요.':'이 영역의 기존 개별 답을 유지해요.'}</p>}
        </section>;
      })}</div> : <RegisteredBoardDrawing question={question} decision={decision} pack={pack} assertions={assertions} scopeKey={scopeKey}/>)}
  </section>;
  return active&&typeof document!=='undefined'?createPortal(content,document.body):content;
}

export function RegisteredBoardDrawing({question,decision,pack,assertions,scopeKey}:{question:BoardQuestion;decision?:UserBoardDecision;pack:GamePack;assertions:readonly Assertion[];scopeKey:string}) {
  const members=registeredBoardMembers(question,decision,assertions,scopeKey);
  return decision?.status === 'registered' ? <>
      {!members.length && <p role="status">모서리는 저장했지만 안정적으로 연결할 실물을 찾지 못했어요. 원사진을 참고해 주세요.</p>}
      <p className="small">직접 맞춘 격자 · {members.length}개 실물 연결{decision.unresolvedRefs.length ? ` · 칸 미확인 ${decision.unresolvedRefs.length}개` : ''}</p>
      <div className="pbr-grid-scroll"><div className="pbr-saved-grid" role="grid" aria-label="직접 정합한 저장 그림" style={{gridTemplateColumns:`repeat(${question.template.columns},minmax(60px,1fr))`}}>
        {Array.from({length:question.template.rows*question.template.columns},(_,i) => {
          const row = Math.floor(i/question.template.columns)+1, column = i%question.template.columns+1;
          return <div role="gridcell" className="pbr-cell" key={i} data-registration-row={row} data-registration-column={column}>
            <small>{row}행 {column}열</small>
            {members.filter(m => m.cell.row === row && m.cell.column === column).map(({piece,assertion,cell}) => <div className="pbr-piece" key={cell.ref} data-registration-ref={cell.ref} data-assertion-id={assertion.id} data-drawing-piece={piece.id}>
              <GenericPieceArt pack={pack} piece={piece} size={40}/>
              <span>{piece.label || pack.runtime?.components.find(c => c.id === piece.componentId)?.name || '구성물'}</span>
              {pieceFaceValues(pack,piece,requestedFaceProperties(assertion,piece.id)).filter(v => !v.unknown && !v.absent).map(value => <span key={value.id} data-piece-face-property={value.id}>{value.text}</span>)}
            </div>)}
          </div>;
        })}
      </div></div>
    </> : null;
}
