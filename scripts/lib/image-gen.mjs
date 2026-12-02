import fs from 'node:fs';
import path from 'node:path';
import {getAspectSpec} from './aspect.mjs';
import {loadAssetsManifest, registerAsset} from './assets.mjs';
import {resolveFilmContext} from './catalog.mjs';
import {atomicWrite, checkedPath, component} from './files.mjs';
import {argumentValue, IMAGE_PROVIDERS} from './init.mjs';
import {lockDirectory} from './lock.mjs';

function resolveProvider(provider, env) {
  if (!IMAGE_PROVIDERS.includes(provider)) throw new Error(`Invalid image provider: ${provider}`);
  if (provider === 'auto') {
    if (env.GEMINI_API_KEY?.trim()) return 'gemini';
    if (env.OPENAI_API_KEY?.trim()) return 'openai';
    throw new Error('Image generation requires GEMINI_API_KEY or OPENAI_API_KEY; neither key is set');
  }
  const key = provider === 'gemini' ? 'GEMINI_API_KEY' : 'OPENAI_API_KEY';
  if (!env[key]?.trim()) throw new Error(`Image generation with ${provider} requires ${key}`);
  return provider;
}

async function generateImage(provider, prompt, aspect, env, fetchFn) {
  const gemini = provider === 'gemini';
  const model = gemini
    ? (env.GEMINI_IMAGE_MODEL?.trim() || 'imagen-4.0-generate-001')
    : (env.OPENAI_IMAGE_MODEL?.trim() || 'gpt-image-1');
  const url = gemini
    ? `https://generativelanguage.googleapis.com/v1beta/models/${model}:predict`
    : 'https://api.openai.com/v1/images/generations';
  const headers = gemini
    ? {'x-goog-api-key': env.GEMINI_API_KEY.trim()}
    : {Authorization: `Bearer ${env.OPENAI_API_KEY.trim()}`};
  const body = gemini
    ? {instances: [{prompt}], parameters: {sampleCount: 1, aspectRatio: aspect, outputOptions: {mimeType: 'image/png'}}}
    : {model, prompt, n: 1, output_format: 'png', size: aspect === '9:16' ? '1024x1536' : '1536x1024'};
  const response = await fetchFn(url, {
    method: 'POST',
    headers: {'Content-Type': 'application/json', ...headers},
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`${provider} image generation failed for ${model} (HTTP ${response.status})`);
  const result = await response.json();
  const encoded = gemini ? result.predictions?.[0]?.bytesBase64Encoded : result.data?.[0]?.b64_json;
  const png = typeof encoded === 'string' ? Buffer.from(encoded, 'base64') : Buffer.alloc(0);
  if (png.length < 24 || png.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' ||
      png.toString('ascii', 12, 16) !== 'IHDR' || !png.readUInt32BE(16) || !png.readUInt32BE(20))
    throw new Error(`${provider} returned no valid PNG for ${model}`);
  return {model, png, width: png.readUInt32BE(16), height: png.readUInt32BE(20)};
}

export async function runGenerateAsset(argv, {fetchFn = globalThis.fetch, env = process.env} = {}) {
  const args = {};
  const flags = {'--film': 'film', '--prompt': 'prompt', '--id': 'id', '--provider': 'provider', '--aspect': 'aspect'};
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (!Object.hasOwn(flags, flag)) throw new Error(`Unknown flag for generate-asset: ${flag}`);
    args[flags[flag]] = argumentValue(argv, i++);
  }
  const {film, runDir} = resolveFilmContext(args.film);
  if (film.allowAiImages !== true)
    throw new Error('AI image generation is disabled by default; init with --allow-ai-images to enable it');
  const id = component(args.id, 'asset id');
  const prompt = args.prompt?.trim();
  if (!prompt) throw new Error('--prompt <text> is required');
  const {aspect} = getAspectSpec(args.aspect ?? film.aspect);
  const provider = resolveProvider(args.provider ?? film.imageProvider ?? 'auto', env);
  const file = checkedPath(path.join(runDir, 'assets', 'ai', `${id}.png`));
  const unlock = lockDirectory(runDir);
  try {
    const previous = loadAssetsManifest(runDir).assets.find((asset) => asset.id === id);
    if (previous && previous.kind !== 'ai-image') throw new Error(`Asset id already registered: ${id}`);
    const {png, model, width, height} = await generateImage(provider, prompt, aspect, env, fetchFn);
    fs.mkdirSync(path.dirname(file), {recursive: true});
    atomicWrite(file, png);
    const record = registerAsset(runDir, {
      id, kind: 'ai-image', provider, model, prompt, source: 'ai-generated', license: 'generated',
      path: file, relPath: path.relative(runDir, file), width, height,
    });
    console.log(`[generate-asset] ${provider}/${model} -> ${file}`);
    return record;
  } finally {
    unlock();
  }
}
