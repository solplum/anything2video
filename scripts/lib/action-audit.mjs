import fs from 'node:fs';

export const actionDirections = JSON.parse(fs.readFileSync(
  new URL('../../template/src/core/narrative/directions.json', import.meta.url), 'utf8'));

// Opt-in, subject-space samples. Camera motion, grain and background movement cannot inflate them.
export function auditActions(actions = [], events = [], totalFrames) {
  const advisories = [], traces = [], ids = new Set();
  if (!Array.isArray(actions)) throw new TypeError('Expected actions array');
  for (const a of actions) {
    const {id, from, contact, samples: s, follow, sound, soundOffset=0, matchCut, constantSpeed} = a;
    const k = contact-from;
    if (typeof id !== 'string' || !id.trim() || ids.has(id) || !Array.isArray(s) || !s.every(Number.isFinite)
        || ![contact,from,soundOffset].every(Number.isSafeInteger) || from < 1 || k < 1 || k >= s.length
        || s.length>901 || from+s.length-1>totalFrames
        || (follow !== undefined && (!Array.isArray(follow) || follow.length!==s.length || !follow.every(Number.isFinite)))
        || (matchCut !== undefined && (!Number.isSafeInteger(matchCut) || matchCut<=from || matchCut>=from+s.length)))
      throw new Error('Invalid action trace: '+id);
    ids.add(id);
    const warn = msg => advisories.push('action '+id+' @'+contact+': '+msg);
    const speed = s.slice(1,k+1).map((x,i) => Math.abs(x-s[i]));
    const path = speed.reduce((a,b) => a+b,0);
    const peak = Math.max(...speed);
    const ratio = path ? peak*k/path : 0;
    const first = s.findIndex(x=>x>=.999);
    const response = follow?.findIndex(x=>x>=.999);
    const followLag = response == null || response<0 ? null : response-k;
    if (path < .01) warn('no subject travel');
    else if (!constantSpeed && k>=5 && ratio < 1.15) warn('nearly uniform approach');
    if (peak > .72 && k >= 3) warn('more than 72% travel in one frame');
    if (Math.abs(s[k]-1)>.025) warn('target missed at contact');
    if (first >= 0 && first < k-1) warn('target reached early');
    if (follow && followLag === null) warn('secondary did not arrive within window');
    else if (followLag !== null && followLag<=0) warn('secondary has no lag');
    if (sound && !events.some(e=>e.type===sound && e.frame===contact+soundOffset))
      warn('expected '+sound+' at frame '+(contact+soundOffset));
    if (matchCut !== undefined) {
      const i=matchCut-from;
      const step=s[i]-s[i-1];
      const left=i>=2 ? s[i-1]-s[i-2] : step;
      const right=i+1<s.length ? s[i+1]-s[i] : step;
      if (Math.abs(step)>Math.max(.08,3*Math.max(Math.abs(left),Math.abs(right))) ||
          (left*right<0 && Math.min(Math.abs(left),Math.abs(right))>.02))
        warn('check position or direction across match cut '+matchCut);
    }
    traces.push({id,from,contact,peakFrame:from+1+speed.indexOf(peak),
      peakToMean:Number(ratio.toFixed(3)),arrival:first<0?null:from+first,followLag,
      contactError:Number(Math.abs(s[k]-1).toFixed(4))});
  }
  return {measured:traces.length, traces, advisories};
}
