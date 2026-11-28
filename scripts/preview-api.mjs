import {createHash} from 'node:crypto';
import {analyzeTrace,rankRelated,buildNote} from '../src/core.mjs';
import {issue,sources,candidates} from '../fixtures/demo.mjs';
export function previewApi(){return {name:'local-preview-api',configureServer(server){
  server.middlewares.use('/__preview',async(req,res)=>{
    res.setHeader('Content-Type','application/json');
    try {
      let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>40000)throw new Error('Request too large.');}
      const payload=JSON.parse(raw||'{}');const method=req.url.split('?')[0].replace(/^\//,'');
      const context={issue,sources,warning:''};
      if(method==='loadContext'){res.end(JSON.stringify(context));return;}
      const source=payload.sourceId==='paste'?{id:'paste',label:'Pasted traceback',text:payload.text}:sources.find(s=>s.id===payload.sourceId);
      if(!source)throw new Error('Choose a traceback source.');
      const analysis=analyzeTrace(source.text);
      const searched=candidates.filter(c=>JSON.stringify(c.fields).includes(analysis.exception?.type||'NO_MATCH'));
      const related=rankRelated(analysis,searched,issue.id);
      const result={...context,analysis,related,source:{id:source.id,label:source.label},search:{count:searched.length,warning:'',isLast:true}};
      if(method==='analyze'){res.end(JSON.stringify(result));return;}
      const note=buildNote({...result,checks:payload.checks||[]});const digest=createHash('sha256').update(note).digest('hex');
      if(method==='prepareNote'){res.end(JSON.stringify({note,digest,issueKey:issue.key}));return;}
      if(method==='postNote'){
        if(payload.confirmed!==true||payload.digest!==digest)throw new Error('Review the exact preview before posting.');
        res.end(JSON.stringify({commentId:'SIMULATED',issueKey:issue.key,simulated:true}));return;
      }
      res.statusCode=404;res.end(JSON.stringify({error:'Unknown preview operation.'}));
    }catch(error){res.statusCode=400;res.end(JSON.stringify({error:error.message}));}
  });
}};}
