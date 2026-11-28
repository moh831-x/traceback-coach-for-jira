import { createHash } from 'node:crypto';

export const MAX_TRACE = 20000;

export function textFromAdf(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (node.type === 'text') return node.text || '';
  if (node.type === 'hardBreak') return '\n';
  const body = (node.content || []).map(textFromAdf).join('');
  return ['paragraph', 'codeBlock', 'heading', 'listItem'].includes(node.type) ? `${body}\n` : body;
}

export function redact(text) {
  return String(text || '')
    .replace(/\b(?:Bearer\s+)[\w.+\/-]{8,}/gi, 'Bearer [redacted]')
    .replace(/\b(?:sk-(?:proj-)?[\w-]{12,}|gh[pousr]_[\w]{16,}|AKIA[A-Z0-9]{16})\b/g, '[redacted key]')
    .replace(/((?:api[_-]?key|access[_-]?token|password|secret|authorization)\s*[=:]\s*)[^\s,;]+/gi, '$1[redacted]')
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, '[redacted email]')
    .replace(/(?:\/Users\/|\/home\/)[^/\s"']+/g, '/home/[user]')
    .replace(/[A-Z]:\\Users\\[^\\\s"']+/gi, 'C:\\Users\\[user]');
}

function safePath(path) {
  const parts = path.replace(/\\/g, '/').split('/').filter(Boolean);
  return parts.slice(-2).join('/');
}

function diagnosticFor(type) {
  if (/KeyError|ReferenceError|NameError/.test(type)) return {
    title: 'Check the missing name at its boundary',
    test: 'Capture the available keys or names immediately before the failing frame. Reproduce once with the missing value and once with the expected value.',
    interpret: 'If only the missing-value case fails, trace which producer omitted it before deciding on a default or validation change.'
  };
  if (/TypeError|AttributeError|NullPointer/.test(type)) return {
    title: 'Verify the value and its shape',
    test: 'At the last application frame, inspect the value’s type and whether it is null or missing. Compare a failing fixture with a valid fixture.',
    interpret: 'A shape or nullability mismatch points to an input-contract boundary. The traceback alone does not establish where that mismatch began.'
  };
  if (/IndexError|RangeError|ArrayIndex/.test(type)) return {
    title: 'Exercise the collection boundary',
    test: 'Reproduce with an empty collection, the smallest valid collection, and the failing index or range. Record the size and requested position.',
    interpret: 'A failure only at the boundary supports a bounds-handling investigation; check the producer before adding a guard.'
  };
  if (/Timeout|Connection|Network|Socket|HTTP/.test(type)) return {
    title: 'Separate transport from application failure',
    test: 'Reproduce against a known-good endpoint and a deliberately unavailable endpoint. Record timeout, status, retry count, and request identifier without credentials.',
    interpret: 'A transport-only failure supports checking connectivity or timeout policy. Do not retry a write until its outcome is known.'
  };
  if (/ValueError|NumberFormat|SyntaxError|JSONDecode/.test(type)) return {
    title: 'Reduce the failing input',
    test: 'Create a minimal failing input and a neighboring valid input. Record the parser or validation boundary that distinguishes the two.',
    interpret: 'If the smaller fixture still fails, use it as the regression case. Confirm the intended input contract before changing validation.'
  };
  return {
    title: 'Reproduce at the last application frame',
    test: 'Create the smallest input that reaches the last application frame. Compare one failing run with one passing run and record the first observable difference.',
    interpret: 'Use the difference to form a testable hypothesis. Stack proximity and a matching fingerprint do not prove a root cause.'
  };
}

export function analyzeTrace(input) {
  if (typeof input !== 'string' || input.length > MAX_TRACE) throw new Error(`Use a traceback of at most ${MAX_TRACE.toLocaleString()} characters.`);
  const lines = input.split(/\r?\n/);
  const frames = [];
  const exceptions = [];
  let language = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    let m;
    if ((m = line.match(/^File ["'](.+?)["'], line (\d+)(?:, in (.+))?$/))) {
      language = 'Python';
      frames.push({ file: safePath(m[1]), line: Number(m[2]), function: m[3] || '<module>', evidenceLine: i + 1 });
    } else if ((m = line.match(/^at\s+(?:(.*?)\s+\()?(.+?):(\d+):(\d+)\)?$/))) {
      language = 'JavaScript';
      frames.push({ file: safePath(m[2]), line: Number(m[3]), column: Number(m[4]), function: m[1] || '<anonymous>', evidenceLine: i + 1 });
    } else if ((m = line.match(/^at\s+([\w.$<>]+)\(([^():]+):(\d+)\)$/))) {
      language = 'JVM';
      frames.push({ file: safePath(m[2]), line: Number(m[3]), function: m[1], evidenceLine: i + 1 });
    }
    const error = line.match(/^(?:Caused by:\s*|Exception in thread "[^"]+"\s*|Uncaught(?: \(in promise\))?\s+)?([\w.$]*(?:Error|Exception|Interrupt|Exit)(?:Group)?)(?::\s*(.*))?$/);
    if (error) exceptions.push({ type: error[1], message: redact(error[2] || '').slice(0,300), evidenceLine: i + 1 });
  }
  if (!frames.length || !exceptions.length) return { valid:false, reason:'No complete supported traceback found. Include an exception line and at least one Python, JavaScript, or JVM stack frame.', frameCount:frames.length };
  const exception = exceptions.at(-1);
  // JVM and JavaScript stacks start at the failure; Python stacks end there.
  const afterException=frames.filter(f=>f.evidenceLine>exception.evidenceLine);
  const activeFrames=language!=='Python'&&afterException.length?afterException:frames;
  const relevant = language === 'Python' ? activeFrames.slice(-5) : activeFrames.slice(0,5);
  const canonical = [language, exception.type, ...relevant.map(f=>`${f.file}:${f.function}`)].join('|');
  const fingerprint = `TC-${createHash('sha256').update(canonical).digest('hex').slice(0,16).toUpperCase()}`;
  return {
    valid:true, language, fingerprint, exception, exceptions,
    frames:frames.slice(0,40), frameCount:frames.length,
    focus:language === 'Python' ? activeFrames.at(-1) : activeFrames[0],
    diagnostic:diagnosticFor(exception.type),
    redactedPreview:redact(input).slice(0,MAX_TRACE),
    limitations:'Fingerprint ignores line numbers and error values. It groups similar stacks; it does not prove the same cause. Diagnostic steps are rules, not AI-generated conclusions.'
  };
}

export function rankRelated(analysis, issues, currentId) {
  if (!analysis.valid) return [];
  return issues.filter(issue=>String(issue.id)!==String(currentId)).map(issue=>{
    const candidate=analyzeTrace(textFromAdf(issue.fields.description).slice(0,MAX_TRACE));
    const exact=candidate.valid && candidate.fingerprint===analysis.fingerprint;
    const text=`${issue.fields.summary || ''}\n${textFromAdf(issue.fields.description)}`;
    const sameType=candidate.valid ? candidate.exception.type===analysis.exception.type : new RegExp(`\\b${analysis.exception.type.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}\\b`).test(text);
    const sameFile=analysis.focus && text.includes(analysis.focus.file.split('/').at(-1));
    const reasons=exact ? ['Same normalized stack fingerprint'] : [sameType&&`Mentions ${analysis.exception.type}`,sameFile&&`Mentions ${analysis.focus.file.split('/').at(-1)}`].filter(Boolean);
    return {
      key:issue.key,summary:issue.fields.summary,status:issue.fields.status?.name || 'Unknown',
      assignee:issue.fields.assignee?.displayName || 'Unassigned',
      versions:(issue.fields.fixVersions||[]).map(v=>v.name),
      score:exact?100:(sameType?35:0)+(sameFile?25:0),exact,reasons
    };
  }).filter(i=>i.score>0).sort((a,b)=>b.score-a.score||a.key.localeCompare(b.key)).slice(0,8);
}

export function buildNote({issue,analysis,related=[],checks=[],search={},source={}}) {
  if (!analysis?.valid) throw new Error('Analyze a supported traceback before preparing a note.');
  const focus=analysis.focus;
  const checked=new Set(checks.filter(c=>['reproduced','contract','regression'].includes(c)));
  return [
    'Traceback Coach · diagnostic handoff',
    `Issue: ${issue.key} · ${analysis.language} · ${analysis.exception.type}`,
    `Source: ${source.label || 'Reviewed traceback'}`,
    `Fingerprint: ${analysis.fingerprint} (similarity signal, not a root-cause finding)`,
    `Frame: ${focus.file}:${focus.line} in ${focus.function} · input line ${focus.evidenceLine}`,
    '', 'NEXT DIAGNOSTIC', analysis.diagnostic.test, analysis.diagnostic.interpret,
    '', 'RELATED WORK (visible project search; description-based evidence)',
    ...(Number.isInteger(search.count)?[`Inspected ${search.count} visible search results; other issues’ comments were not searched.`]:[]),
    ...(search.warning?[`Search limitation: ${search.warning}`]:[]),
    ...(related.length ? related.slice(0,5).map(i=>`${i.key} · ${i.status} · ${i.reasons.join('; ')}`) : [search.warning?'No related evidence is available from this search.':'No supporting match found in the inspected results. This does not establish that the issue is new.']),
    '', 'VERIFICATION CHECKLIST',
    `${checked.has('reproduced')?'[x]':'[ ]'} Failing and passing fixtures reproduced`,
    `${checked.has('contract')?'[x]':'[ ]'} Input contract checked at the failing boundary`,
    `${checked.has('regression')?'[x]':'[ ]'} Regression test added and result reviewed`,
    '', 'This note uses deterministic traceback rules and Jira evidence. No code was executed. No root cause or fix is asserted.'
  ].join('\n');
}

export function adfNote(text) {
  return {type:'doc',version:1,content:text.split('\n').map(line=>({type:'paragraph',content:line?[{type:'text',text:line}]:[]}))};
}
