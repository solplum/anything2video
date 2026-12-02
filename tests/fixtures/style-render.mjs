import {loadTemplate, templateRequire} from './load-template.mjs';

export const React = templateRequire('react');
export const h = React.createElement;
const {renderToStaticMarkup} = templateRequire('react-dom/server');
export const parse = (markup) => templateRequire('cheerio').load(markup, {xmlMode: true});

export function styleFixture(entry, context = {}, hooks = {}) {
  const film = {frame: 50, hanziData: {}, timeline: {totalFrames: 120}, ...context};
  const components = loadTemplate('styles/' + entry, {react: {...React, useContext: () => film, ...hooks}});
  const render = (...children) => renderToStaticMarkup(h(React.Fragment, null, ...children));
  return {components, film, render};
}

// Use the same Chromium build as Remotion to check painted pixels without font/audio startup.
export async function stylePixels(t, width, height) {
  const {resolveBrowserExecutable} = await import('../../scripts/lib/remotion-host.mjs');
  const {execFileSync} = await import('node:child_process');
  const renderer = templateRequire('@remotion/renderer');
  const browser = await renderer.openBrowser('chrome', {browserExecutable: await resolveBrowserExecutable()});
  t.after(() => browser.close({silent: true}));
  const page = await browser.newPage({
    context: () => null,
    logLevel: 'error',
    indent: false,
    pageIndex: 0,
    onBrowserLog: null,
    onLog: () => {},
  });
  await page.setViewport({width, height, deviceScaleFactor: 1});
  return async (markup) => {
    await page.evaluate(async (html) => {
      document.body.style.cssText = 'margin:0;background:white';
      document.body.innerHTML = html;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }, markup);
    const {
      value: {data},
    } = await page._client().send('Page.captureScreenshot', {format: 'png'});
    const bytes = execFileSync('ffmpeg', ['-v', 'error', '-i', 'pipe:0', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], {
      input: Buffer.from(data, 'base64'),
      maxBuffer: width * height * 4,
    });
    return {bytes, at: (x, y) => [...bytes.subarray((y * width + x) * 3, (y * width + x) * 3 + 3)]};
  };
}
