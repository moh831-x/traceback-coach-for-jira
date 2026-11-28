import test from 'node:test';
import assert from 'node:assert/strict';
import {createCoachService} from '../src/service.mjs';
import {adfNote} from '../src/core.mjs';
import {pythonTrace,candidates} from '../fixtures/demo.mjs';

function setup(){
  const state={posts:[],comments:[],search:structuredClone(candidates),failSearch:false,ambiguousWrite:false};
  const issue={id:'10418',key:'SHOP-418',fields:{summary:'Guest checkout error',description:adfNote(pythonTrace),project:{id:'10001',name:'Shop Platform'},status:{name:'In Progress'},assignee:null,fixVersions:[],issuelinks:[]}};
  const operations=createCoachService({
    route:(strings,...values)=>strings.reduce((s,part,i)=>s+part+(i<values.length?encodeURIComponent(String(values[i])):''),''),
    requestJira:async(path,options)=>{
      if(path.includes('/search/'))return {ok:!state.failSearch,status:state.failSearch?403:200,json:async()=>({issues:state.search,isLast:true})};
      if(path.includes('/comment')){
        if(options.method==='POST'){
          state.posts.push({path,body:JSON.parse(options.body)});state.comments.unshift({id:'99',body:JSON.parse(options.body).body});
          if(state.ambiguousWrite)throw new Error('Network response lost');
          return {ok:true,json:async()=>({id:'99'})};
        }
        return {ok:true,json:async()=>({comments:state.comments,total:state.comments.length})};
      }
      assert.match(path,/^\/rest\/api\/3\/issue\/10418\?/);
      return {ok:true,json:async()=>issue};
    }
  });
  return {state,operations,context:{extension:{issue:{id:'10418'}}},payload:{sourceId:'description',checks:[]}};
}

test('server requires a trusted Jira context and ignores caller-provided destinations',async()=>{
  const {operations,context,payload,state}=setup();
  await assert.rejects(operations.loadContext({context:{}}),/Open Traceback Coach/);
  const preview=await operations.prepareNote({context,payload:{...payload,issueId:'99999'}});
  await operations.postNote({context,payload:{...payload,issueId:'99999',confirmed:true,digest:preview.digest}});
  assert.equal(state.posts[0].path,'/rest/api/3/issue/10418/comment');
});
test('post requires confirmation and the exact fresh preview',async()=>{
  const {operations,context,payload,state}=setup();
  await assert.rejects(operations.postNote({context,payload}),/Review and confirm/);
  const preview=await operations.prepareNote({context,payload});
  state.search[0]={...state.search[0],fields:{...state.search[0].fields,status:{name:'Reopened'}}};
  await assert.rejects(operations.postNote({context,payload:{...payload,confirmed:true,digest:preview.digest}}),/context changed/);
  assert.equal(state.posts.length,0);
});
test('ambiguous writes are surfaced, and a later attempt detects the existing exact note',async()=>{
  const {operations,context,payload,state}=setup();
  const preview=await operations.prepareNote({context,payload});state.ambiguousWrite=true;
  await assert.rejects(operations.postNote({context,payload:{...payload,confirmed:true,digest:preview.digest}}),/response lost/);
  assert.equal(state.posts.length,1);
  const result=await operations.postNote({context,payload:{...payload,confirmed:true,digest:preview.digest}});
  assert.equal(result.duplicate,true);assert.equal(state.posts.length,1);
});
test('unavailable search produces an explicit limitation instead of claiming no duplicates',async()=>{
  const {operations,context,payload,state}=setup();state.failSearch=true;
  const result=await operations.analyze({context,payload});assert.equal(result.analysis.valid,true);assert.equal(result.related.length,0);assert.match(result.search.warning,/unavailable/);
  const preview=await operations.prepareNote({context,payload});assert.match(preview.note,/Search limitation: Related-issue search was unavailable/);
});
