import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {parseArgs} from 'node:util';
import {checkedPath, fileDigest, readJson, writeJson} from '../files.mjs';
import {lockDirectory} from '../lock.mjs';
import {id, local, sourceKey, text} from './library.mjs';

function evidencePath(root, key) {
  return local(root, 'media/evidence/' + id(key,'observation') + '.json');
}

export function record(args) {
  const separator = args.indexOf('--');
  const command = separator<0 ? [] : args.slice(separator+1);
  const multiple = {type:'string',multiple:true,default:[]};
  const single = {type:'string'};
  const {values:v} = parseArgs({args:separator<0?args:args.slice(0,separator),
    options:{project:single,id:single,cwd:single,input:multiple,output:multiple,screen:multiple,expect:multiple,witness:single}});
  const root = checkedPath(text(v.project,'--project'));
  const unlock=lockDirectory(root);
  try {
    return observe(root,v,command);
  } finally {
    unlock();
  }
}

function observe(root,v,command) {
  const destination = evidencePath(root,v.id);
  const cwd=v.cwd ? local(root,v.cwd) : root;
  if (!v.expect.length || Boolean(command.length) === Boolean(v.witness))
    throw new Error('Use --expect with either --witness <text-file> or -- <trusted executable> [args]');
  const hashes = names=>Object.fromEntries(names.map(name=>[name,fileDigest(local(root,name))]));
  const inputs = hashes(v.input);
  const stdout = command.length ? execFileSync(command[0],command.slice(1),{
    cwd,windowsHide:true,encoding:'utf8',timeout:180000,maxBuffer:1024*1024,stdio:['ignore','pipe','inherit'],
  }) : fs.readFileSync(local(root,v.witness),'utf8');
  for (const expected of v.expect) {
    if (!stdout.includes(text(expected,'--expect'))) throw new Error('Missing expected result: ' + expected);
  }
  for (const name of v.input)
    if (inputs[name] !== fileDigest(local(root,name))) throw new Error('Observation input changed: ' + name);
  const artifacts = hashes([...v.output,...v.screen,...(v.witness?[v.witness]:[])]);
  const executable=command.length && path.basename(command[0]).replace(/\.exe$/i,'');
  const shown=command.length && [executable,...command.slice(1)].map(s=>/^[\w./:@+=-]+$/u.test(s)?s:JSON.stringify(s)).join(' ');
  const receipt = {version:1,id:v.id,kind:command.length?'command':'observation',inputs,artifacts,
    ...(command.length && {executable,cwd:v.cwd??'.',commandDigest:sourceKey(shown)}),
    screens:v.screen,expected:v.expect,stdout:stdout.trim()};
  fs.mkdirSync(path.dirname(destination),{recursive:true});
  writeJson(destination,receipt);
  console.log('[studio] verified ' + v.id + ' → ' + destination);
}

export function observation(root,key) {
  const receipt = readJson(evidencePath(root,key));
  if (receipt.version!==1 || receipt.id!==key || !receipt.expected?.length ||
      !receipt.expected.every(item=>receipt.stdout.includes(text(item,'expected output'))))
    throw new Error('Invalid observation ' + key);
  for (const files of [receipt.inputs,receipt.artifacts])
    for (const [name,sha] of Object.entries(files))
      if (fileDigest(local(root,name))!==sha) throw new Error('Stale observation ' + key + ': ' + name);
  return receipt;
}
