import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeTrace,rankRelated,redact,textFromAdf,buildNote,adfNote} from '../src/core.mjs';
import {pythonTrace,jsTrace,issue,candidates} from '../fixtures/demo.mjs';

test('Python evidence identifies the final frame and its source line',()=>{
  const a=analyzeTrace(pythonTrace);assert.equal(a.language,'Python');assert.equal(a.exception.type,'KeyError');
  assert.deepEqual(a.focus,{file:'domain/contact.py',line:27,function:'build_contact',evidenceLine:4});
});
test('fingerprint tolerates line/value changes while distinguishing another function',()=>{
  const a=analyzeTrace(pythonTrace),b=analyzeTrace(pythonTrace.replaceAll('email','phone').replace('line 27','line 29'));
  assert.equal(a.fingerprint,b.fingerprint);
  assert.notEqual(a.fingerprint,analyzeTrace(pythonTrace.replace('in build_contact','in resolve_contact')).fingerprint);
});
test('JavaScript points to the first failing frame',()=>{
  const a=analyzeTrace(jsTrace);assert.equal(a.language,'JavaScript');assert.equal(a.focus.line,42);assert.equal(a.focus.function,'estimateShipping');
  assert.equal(analyzeTrace(jsTrace.replace('TypeError:','Uncaught (in promise) TypeError:')).exception.type,'TypeError');
});
test('JVM caused-by exceptions select their own frame',()=>{
  const a=analyzeTrace('java.lang.RuntimeException: outer\n at app.Main.run(Main.java:30)\nCaused by: java.lang.NullPointerException: absent\n at app.Contact.build(Contact.java:12)\n at app.Main.run(Main.java:30)');
  assert.equal(a.language,'JVM');assert.equal(a.exception.type,'java.lang.NullPointerException');assert.equal(a.focus.file,'Contact.java');
});
test('partial or malformed traces do not produce a diagnosis',()=>{
  assert.equal(analyzeTrace('KeyError: email').valid,false);assert.equal(analyzeTrace('just some text').valid,false);
  assert.throws(()=>analyzeTrace('a'.repeat(20001)),/20,000/);assert.throws(()=>analyzeTrace(null));
});
test('redaction removes recognizable credentials, user roots, and emails',()=>{
  const text='password=secret123 api_key=private123 Bearer abcdefghijklmnop user@example.com /Users/alex/code.py C:\\Users\\alex\\code.py';
  const result=redact(text);for(const value of ['secret123','private123','abcdefghijklmnop','user@example.com','/Users/alex','Users\\alex'])assert.ok(!result.includes(value));
});
test('related ranking distinguishes stack evidence from text overlap and omits current issue',()=>{
  const results=rankRelated(analyzeTrace(pythonTrace),candidates,'10418');assert.equal(results[0].key,'SHOP-291');assert.equal(results[0].exact,true);
  assert.equal(results.find(i=>i.key==='SHOP-402').exact,false);assert.ok(!results.some(i=>i.key==='SHOP-403'));
  assert.ok(!rankRelated(analyzeTrace(pythonTrace),candidates,'10291').some(i=>i.key==='SHOP-291'));
});
test('handoff preserves unchecked work and excludes raw error values and source excerpts',()=>{
  const analysis=analyzeTrace(pythonTrace);const note=buildNote({issue,analysis,related:rankRelated(analysis,candidates,issue.id),checks:['reproduced','forged-check']});
  assert.match(note,/\[x\] Failing/);assert.match(note,/\[ \] Regression/);assert.ok(!note.includes('cart["email"]'));assert.ok(!note.includes("KeyError: 'email'"));assert.match(note,/SHOP-291/);
  assert.equal(textFromAdf(adfNote(note)).trim(),note.trim());
});
