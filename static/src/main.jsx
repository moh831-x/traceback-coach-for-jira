import React, {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import './style.css';

const preview=import.meta.env.DEV;
let bridgePromise;
const bridge=()=>bridgePromise ||= import('@forge/bridge');
async function call(name,payload={}) {
  if(preview) {
    const response=await fetch(`/__preview/${name}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    const body=await response.json();if(!response.ok) throw new Error(body.error || 'Preview request failed.');return body;
  }
  return (await bridge()).invoke(name,payload);
}
function openIssue(key) {if(!preview) bridge().then(b=>b.router.open(`/browse/${key}`));}
const checklist=[['reproduced','Reproduced both failing and passing fixtures'],['contract','Checked the input contract at the boundary'],['regression','Added a regression test and reviewed the result']];

function App() {
  const [context,setContext]=useState(null);
  const [sourceId,setSourceId]=useState('description');
  const [text,setText]=useState('');
  const [report,setReport]=useState(null);
  const [tab,setTab]=useState('investigate');
  const [checks,setChecks]=useState([]);
  const [note,setNote]=useState(null);
  const [busy,setBusy]=useState('loading');
  const [error,setError]=useState('');
  const [posted,setPosted]=useState(null);
  const [uncertain,setUncertain]=useState(false);

  useEffect(()=>{let live=true;call('loadContext').then(data=>{if(live)setContext(data);}).catch(e=>{if(live)setError(e.message);}).finally(()=>{if(live)setBusy('');});
    if(!preview) bridge().then(b=>b.view.theme.enable()).catch(()=>{});return()=>{live=false;};},[]);

  const source=context?.sources.find(s=>s.id===sourceId);
  const payload={sourceId,text,checks};
  function reset(){setReport(null);setNote(null);setPosted(null);setChecks([]);setError('');setUncertain(false);setTab('investigate');}
  async function analyze(){setBusy('analyzing');setError('');setNote(null);setPosted(null);setChecks([]);setUncertain(false);
    try{const result=await call('analyze',payload);setReport(result);setContext(result);if(!result.analysis.valid)setError(result.analysis.reason);}
    catch(e){setError(e.message);}finally{setBusy('');}}
  async function prepare(){setBusy('preparing');setError('');try{setNote(await call('prepareNote',payload));}catch(e){setError(e.message);}finally{setBusy('');}}
  async function post(){setBusy('posting');setError('');try{setPosted(await call('postNote',{...payload,digest:note.digest,confirmed:true}));setNote(null);}
    catch(e){setError(`Posting was not confirmed. ${e.message} Check the Jira comment activity before trying again.`);setUncertain(true);}
    finally{setBusy('');}}
  function download(){const blob=new Blob([JSON.stringify({issue:context.issue.key,source:report.source,analysis:report.analysis,related:report.related,search:report.search,checks},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`${context.issue.key}-traceback-evidence.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  const a=report?.analysis?.valid ? report.analysis : null;

  return <main>
    {preview&&<div className="preview-banner">LOCAL PREVIEW <span>Sample Jira data · posting is simulated</span></div>}
    <header className="topbar"><div className="brand"><img src="./icon.svg" alt=""/><div><h1>Traceback Coach</h1><p>From stack trace to a useful next step.</p></div></div><span className="pill neutral"><i/>Runs on Forge</span></header>
    {busy==='loading'&&<section className="empty"><span className="spinner"/><h2>Loading your Jira context</h2><p>Reading this work item and its latest comments.</p></section>}
    {error&&<div className="alert" role="alert"><strong>{uncertain?'Check the outcome in Jira':'Something needs attention'}</strong><p>{error}</p>{uncertain&&<button onClick={()=>{setNote(null);setError('');setUncertain(false);}}>I checked Jira activity</button>}{!context&&<button onClick={()=>location.reload()}>Reload panel</button>}</div>}
    {context&&<>
      <section className="issue-strip"><div><button className="issue-key" onClick={()=>openIssue(context.issue.key)}>{context.issue.key} <span>↗</span></button><span className="status">{context.issue.status}</span><h2>{context.issue.summary}</h2></div><div className="issue-meta"><span>OWNER <b>{context.issue.assignee}</b></span><span>TARGET RELEASE <b>{context.issue.fixVersions.join(', ')||'Not set'}</b></span></div></section>
      <nav aria-label="Investigation steps">{[['investigate','01','Investigate'],['related','02','Related work'],['handoff','03','Handoff']].map(([id,n,label])=><button key={id} aria-current={tab===id?'step':undefined} disabled={id!=='investigate'&&!a} onClick={()=>setTab(id)}><span>{n}</span>{label}{id==='related'&&a&&<em>{report.related.length}</em>}</button>)}</nav>
      {tab==='investigate'&&<div className="workspace">
        <section className="card input-card"><div className="section-label">START WITH THE EVIDENCE</div><h2>Which trace are we investigating?</h2><p className="muted">Choose a Jira source or paste a trace. No code is executed.</p>
          <label htmlFor="source">Traceback source</label><select id="source" value={sourceId} disabled={!!busy} onChange={e=>{setSourceId(e.target.value);reset();}}>{context.sources.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}<option value="paste">Paste a traceback</option></select>
          <label htmlFor="trace">{sourceId==='paste'?'Your traceback':'Source text'}</label><textarea id="trace" spellCheck="false" maxLength={20000} readOnly={sourceId!=='paste'} value={sourceId==='paste'?text:source?.text||''} onChange={e=>{setText(e.target.value);reset();}} placeholder={'TypeError: Cannot read properties of undefined\n    at buildCart (src/cart.js:42:9)'} />
          <div className="input-footer"><span>Python · JavaScript · JVM</span><span>{(sourceId==='paste'?text:source?.text||'').length.toLocaleString()} / 20,000</span></div>
          {context.warning&&<p className="small warning">{context.warning}</p>}
          <button className="primary wide" disabled={!!busy||!(sourceId==='paste'?text:source?.text)} onClick={analyze}>{busy==='analyzing'?'Inspecting trace and Jira context…':a?'Refresh investigation →':'Analyze traceback →'}</button>
          <p className="small privacy">Jira evidence stays within Atlassian. No external AI or analytics service receives it.</p>
        </section>
        <section className="results">{a?<>
          <div className="card signal-card"><div className="signal-heading"><span className="section-label">STACK SIGNATURE</span><span className="pill green">{a.language}</span></div><h2 className="exception">{a.exception.type}</h2><p className="error-message">{a.exception.message||'No exception message supplied'}</p><code className="fingerprint">{a.fingerprint}</code><p className="small">Stable across line-number and error-value changes. Similarity is a lead, not a diagnosis.</p><div className="frame"><span className="frame-dot"/><div><strong>{a.focus.file}:{a.focus.line}</strong><span>{a.focus.function} · source line {a.focus.evidenceLine}</span></div><span className="frame-count">{a.frameCount} frames</span></div></div>
          <div className="card diagnostic"><span className="section-label">ONE TESTABLE NEXT STEP</span><h2>{a.diagnostic.title}</h2><p>{a.diagnostic.test}</p><div className="interpret"><strong>What the result tells you</strong><p>{a.diagnostic.interpret}</p></div><button className="text-button" onClick={()=>setTab('related')}>Connect this to related work <span>→</span></button></div>
        </>:<div className="card empty-state"><div className="trace-art"><span>01</span><div/><span>02</span><div/><span>03</span></div><h2>A trace is a starting point.</h2><p>Connect its failing frame to the people, releases, and previous work already in Jira.</p><ul><li>Recognize the exception and stack</li><li>Find evidence in related work items</li><li>Leave a diagnostic handoff the next person can use</li></ul><span className="small">Rules-based analysis. Every claim has a visible source.</span></div>}</section>
      </div>}
      {tab==='related'&&a&&<div className="related-layout"><section><div className="section-top"><div className="section-label">FOLLOW THE THREAD</div><h2>Related work, with reasons.</h2><p className="muted">Inspected {report.search.count} visible search results in this project. Candidate matches use descriptions; comments on other issues are not inspected.</p></div>{report.search.warning&&<p className="alert small">{report.search.warning}</p>}
        {report.related.length?report.related.map(item=><article className="card related-card" key={item.key}><div className="related-title"><button className="issue-key" onClick={()=>openIssue(item.key)}>{item.key} ↗</button><span className={`pill ${item.exact?'green':'neutral'}`}>{item.exact?'Stack match':'Text overlap'}</span><span className="status">{item.status}</span></div><h3>{item.summary}</h3><div className="reasons">{item.reasons.map(reason=><span key={reason}>↳ {reason}</span>)}</div><div className="related-footer"><span>{item.assignee}</span><span>Fix versions: {item.versions.join(', ')||'Not set'}</span></div></article>):<div className="card"><h3>No supporting matches in these results</h3><p>This does not establish that the issue is new. Try a broader Jira search or check linked work.</p></div>}
      </section><aside className="card context-card"><span className="section-label">EXPLICIT JIRA LINKS</span><h2>The existing connections</h2>{context.issue.links.length?context.issue.links.map(l=><div className="linked-item" key={`${l.key}-${l.relationship}`}><span>{l.relationship}</span><button className="issue-key" onClick={()=>openIssue(l.key)}>{l.key} ↗</button><p>{l.summary}</p></div>):<p className="muted">No linked work items are recorded on this issue.</p>}<hr/><p className="small">A stack match can point to previous work. Check its resolution and release before treating it as a duplicate.</p><button className="primary wide" onClick={()=>setTab('handoff')}>Prepare the handoff →</button></aside></div>}
      {tab==='handoff'&&a&&<div className="handoff-layout"><section className="card"><span className="section-label">MAKE THE NEXT STEP CLEAR</span><h2>Leave evidence, not a guess.</h2><p className="muted">Only check work you have completed. Unchecked items remain visible in the note.</p><div className="checklist">{checklist.map(([id,label])=><label key={id}><input type="checkbox" checked={checks.includes(id)} disabled={!!busy||!!note} onChange={e=>{setChecks(prev=>e.target.checked?[...prev,id]:prev.filter(c=>c!==id));setPosted(null);}}/><span>{label}</span></label>)}</div><div className="note-facts"><span>DESTINATION <strong>{context.issue.key} · Jira comment</strong></span><span>INCLUDED <strong>Stack signature, diagnostic, related evidence, checklist</strong></span><span>EXCLUDED <strong>Raw traceback and source-code excerpts</strong></span></div><button className="primary" disabled={!!busy||!!note} onClick={prepare}>{busy==='preparing'?'Refreshing evidence…':'Preview diagnostic note →'}</button><button className="secondary" disabled={!!busy} onClick={download}>Export evidence JSON</button><p className="small">Review the export before sharing. Heuristic redaction may miss sensitive values.</p></section>
        <section className="card note-preview"><div className="signal-heading"><span className="section-label">EXACT COMMENT PREVIEW</span>{note&&<span className="pill neutral">Not posted</span>}</div>{posted?<div className="success" role="status"><div>✓</div><h2>{preview?'Preview complete':posted.duplicate?'This note is already present':'Diagnostic note posted'}</h2><p>{preview?'Local preview only. No Jira comment was created.':`Saved to ${posted.issueKey}.`}</p>{!preview&&<button className="secondary" onClick={()=>openIssue(posted.issueKey)}>Open Jira activity ↗</button>}</div>:note?<><pre>{note.note}</pre><div className="post-controls"><button className="secondary" disabled={!!busy} onClick={()=>setNote(null)}>Back to checklist</button><button className="primary" disabled={!!busy||uncertain} onClick={post}>{busy==='posting'?'Posting…':preview?'Simulate posting':`Post to ${note.issueKey}`}</button></div><p className="small">Posting creates one Jira comment as you. The app does not change status, assignee, or code.</p></>:<div className="empty-note"><span>↗</span><h3>Your handoff will appear here.</h3><p>Preview it to refresh the Jira evidence and inspect the exact text before posting.</p></div>}</section></div>}
      {a&&<details className="evidence-details"><summary>Inspect parsed frames and redacted input</summary><div className="frame-list">{a.frames.map((frame,i)=><div key={i}><span>{String(i+1).padStart(2,'0')}</span><code>{frame.file}:{frame.line}</code><span>{frame.function}</span><small>input line {frame.evidenceLine}</small></div>)}</div><p className="small">Redaction is heuristic. Review before exporting or sharing.</p><pre>{a.redactedPreview}</pre></details>}
      <footer><span>TRACEBACK COACH FOR JIRA</span><p>Evidence first. One diagnostic at a time.</p><span>Built for Codegeist 2026</span></footer>
    </>}
  </main>;
}
createRoot(document.getElementById('root')).render(<App/>);
