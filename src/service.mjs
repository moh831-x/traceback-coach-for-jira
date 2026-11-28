import { analyzeTrace, textFromAdf, rankRelated, buildNote, adfNote, MAX_TRACE } from './core.mjs';

export function createCoachService({requestJira,route}) {
const operations = {};
const fields = 'summary,description,status,assignee,project,fixVersions,versions,issuelinks,labels';

function issueId(context) {
  const id = context?.extension?.issue?.id;
  if (!id || !/^\d+$/.test(String(id))) throw new Error('Open Traceback Coach from a Jira work item.');
  return String(id);
}

async function jira(path, options={}) {
  const response=await requestJira(path,{headers:{Accept:'application/json','Content-Type':'application/json'},...options});
  if(!response.ok) throw new Error(`Jira returned ${response.status}. Check your access and try again.`);
  return response.json();
}

async function load(context) {
  const id=issueId(context);
  const issue=await jira(route`/rest/api/3/issue/${id}?fields=${fields}`);
  let comments=[]; let warning='';
  try {
    const result=await jira(route`/rest/api/3/issue/${id}/comment?maxResults=20&orderBy=-created`);
    comments=result.comments || [];
    if(result.total>comments.length) warning=`Only the latest ${comments.length} of ${result.total} comments were inspected.`;
  } catch { warning='Comments could not be loaded; the description is still available.'; }
  const sources=[{id:'description',label:'Issue description',text:textFromAdf(issue.fields.description).slice(0,MAX_TRACE)},
    ...comments.map(c=>({id:`comment:${c.id}`,label:`Comment · ${c.author?.displayName || 'Jira user'} · ${c.created?.slice(0,10) || ''}`,text:textFromAdf(c.body).slice(0,MAX_TRACE)}))];
  return {issue,sources,warning};
}

async function analyze(context,payload) {
  const loaded=await load(context);
  const source=payload?.sourceId==='paste' ? {id:'paste',label:'Pasted traceback',text:payload.text} : loaded.sources.find(s=>s.id===payload?.sourceId);
  if(!source) throw new Error('Choose an available source and analyze again.');
  const analysis=analyzeTrace(source.text);
  if(!analysis.valid) return {...loaded,analysis,related:[],source:{id:source.id,label:source.label},search:{count:0,warning:''}};
  const projectId=String(loaded.issue.fields.project.id);
  if(!/^\d+$/.test(projectId)) throw new Error('Invalid Jira project.');
  const token=analysis.exception.type.split('.').at(-1).replace(/[^a-zA-Z0-9_]/g,'');
  let candidates=[]; let searchWarning=''; let isLast=true;
  try {
    const result=await jira(route`/rest/api/3/search/jql`,{method:'POST',body:JSON.stringify({
      jql:`project = ${projectId} AND text ~ "${token}" ORDER BY updated DESC`,
      fields:['summary','description','status','assignee','fixVersions'],maxResults:30
    })});
    candidates=result.issues || [];isLast=result.isLast!==false;
    if(!isLast) searchWarning='Search capped at the 30 most recently updated matching issues.';
  } catch { searchWarning='Related-issue search was unavailable. No absence of duplicates can be inferred.'; }
  const related=rankRelated(analysis,candidates,loaded.issue.id);
  return {...loaded,analysis,related,source:{id:source.id,label:source.label},search:{count:candidates.length,warning:searchWarning,isLast}};
}

operations.loadContext=async({context})=>{
  const loaded=await load(context);
  return {...loaded,issue:publicIssue(loaded.issue)};
};

function publicIssue(issue) {
  return {id:issue.id,key:issue.key,summary:issue.fields.summary,status:issue.fields.status?.name || 'Unknown',project:issue.fields.project?.name,
    assignee:issue.fields.assignee?.displayName || 'Unassigned',fixVersions:(issue.fields.fixVersions||[]).map(v=>v.name),
    links:(issue.fields.issuelinks||[]).map(l=>{const other=l.outwardIssue||l.inwardIssue;return other?{key:other.key,summary:other.fields?.summary,relationship:l.outwardIssue?l.type.outward:l.type.inward}:null;}).filter(Boolean)};
}

operations.analyze=async({context,payload})=>{
  const result=await analyze(context,payload);
  return {...result,issue:publicIssue(result.issue)};
};

operations.prepareNote=async({context,payload})=>{
  const result=await analyze(context,payload);
  const note=buildNote({...result,checks:Array.isArray(payload.checks)?payload.checks:[]});
  return {note,issueKey:result.issue.key,digest:await digest(note)};
};

async function digest(text) {
  const {createHash}=await import('node:crypto');
  return createHash('sha256').update(text).digest('hex');
}

operations.postNote=async({context,payload})=>{
  if(payload?.confirmed!==true) throw new Error('Review and confirm the note before posting.');
  const result=await analyze(context,payload);
  const note=buildNote({...result,checks:Array.isArray(payload.checks)?payload.checks:[]});
  if(await digest(note)!==payload.digest) throw new Error('Jira context changed. Prepare the note again and review the updated preview.');
  // Exact duplicate notes are ignored; an ambiguous network error is never retried automatically.
  if(result.sources.some(s=>s.id.startsWith('comment:')&&s.text.trim()===note.trim())) return {duplicate:true,issueKey:result.issue.key};
  const comment=await jira(route`/rest/api/3/issue/${issueId(context)}/comment`,{method:'POST',body:JSON.stringify({body:adfNote(note)})});
  return {commentId:comment.id,issueKey:result.issue.key};
};

return operations;
}
