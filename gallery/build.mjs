// Run with Node from any directory. The offline kit can rebuild itself too.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
const root = fileURLToPath(new URL('.', import.meta.url));
const portable = existsSync(resolve(root, 'src/particles.js'));
const read = name => readFileSync(resolve(root, name));
const src = name => read(portable ? 'src/' + name : name).toString();
const out = resolve(process.argv[2] || (portable ? root : 'RecurSci-Particles'));
const save = (name, data) => writeFileSync(resolve(out, name), data);
mkdirSync(resolve(out, 'src'), { recursive: true });
const template = src(portable ? 'preview.html' : 'preview.html.in');
const css = src('particles.css');
const script = portable ? src('particles.js') : src('particles.js') + '\n' + src('player.js');
if (root !== out) {
  save('build.mjs', read('build.mjs'));
  save('README.md', read('README.md'));
  save('compare.png', read('compare.png'));
  save('src/particles.js', script);
  save('src/particles.css', css);
  save('src/preview.html', template);
}
for (const [number, name, palette, accent] of [
  ['01', 'Blue Orbit', 'cool', '#a3e5fa'],
  ['02', 'Golden Jets', 'warm', '#ffc58a'],
  ['03', 'Gravity Lens', 'lens', '#83f5d5'],
  ['04', 'Binary Stars', 'binary', '#ff9eaa'],
  ['05', 'Stardust Helix', 'helix', '#b8e6ff']
]) {
  const jpg = read((portable ? 'src/' : '../assets/gallery/') + number + '.jpg');
  if (root !== out) save('src/' + number + '.jpg', jpg);
  const poster = 'data:image/jpeg;base64,' + jpg.toString('base64');
  const fields = { name, palette, accent, poster, css, script };
  const html = template.replace(/{{(\w+)}}/g, (_, key) => fields[key]);
  save(number + '-' + name.replace(' ', '-') + '.html', html);
}
