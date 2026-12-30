import { build } from 'esbuild';
import { mkdir, readFile, writeFile, rm } from 'node:fs/promises';
const F = 'node_modules/@fontsource/'; const FONTS = { shrikhand: 'shrikhand/files/shrikhand-latin-400-normal', 'mukta-600': 'mukta/files/mukta-latin-600-normal', 'mukta-700': 'mukta/files/mukta-latin-700-normal' };
await rm('dist', { recursive: true, force: true }); await mkdir('dist', { recursive: true });
const js = (await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: ['es2020', 'safari15'], write: false, legalComments: 'none' })).outputFiles[0].text.replace(/<\/script/g, '<\\/script');
let css = (await build({ entryPoints: ['src/style.css'], bundle: true, minify: true, external: ['fonts/*'], write: false })).outputFiles[0].text;
for (const [name, file] of Object.entries(FONTS)) { const data = (await readFile(`${F}${file}.woff2`)).toString('base64'); const before = css; css = css.replace(new RegExp(`url\\(["']?fonts/${name}\\.woff2["']?\\)`), () => `url(data:font/woff2;base64,${data})`); if (css === before) throw new Error(`${name} is not in the style sheet`); }
const html = (await readFile('src/index.html', 'utf8')).replace('<link rel="stylesheet" href="style.css">', () => `<style>${css}</style>`).replace('<script src="game.js"></script>', () => `<script>${js}</script>`);
await writeFile('dist/index.html', html); await mkdir('dist/home', { recursive: true }); await writeFile('dist/home/index.html', html.replace('<html lang="en">', '<html lang="en" data-home>').replace(/Ninety seconds to untangle/, 'One minute to untangle')); console.log(`one file, ${(html.length / 1024).toFixed(0)} KB`);
