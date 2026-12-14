/* Unisce i fogli di stile elencati in css/main.css in un unico file compatto, css/bundle.css:  node tools/build-css.js
   Le pagine caricano bundle.css (una sola richiesta) invece dei ~25 file di main.css, che il browser scarica uno dopo l'altro.
   main.css resta il file da modificare per l'elenco e l'ordine; i fogli in core/, components/ e sections/ restano i sorgenti.
   Dopo ogni modifica ai CSS si rilancia questo comando e si pubblica anche bundle.css. */
const fs = require('fs');
const path = require('path');

const cssDir = path.join(__dirname, '..', 'css');
const main = fs.readFileSync(path.join(cssDir, 'main.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const files = [...main.matchAll(/@import\s+url\("([^"]+)"\)\s*;/g)].map(m => m[1]);

const minify = css => css
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\s+/g, ' ')
  .replace(/\s*([{};])\s*/g, '$1')
  .replace(/;}/g, '}')
  .trim();

const out = files.map(f => minify(fs.readFileSync(path.join(cssDir, f), 'utf8'))).join('\n');
fs.writeFileSync(path.join(cssDir, 'bundle.css'), '/* GENERATO da tools/build-css.js: non modificare */\n' + out + '\n');
console.log('css/bundle.css: ' + files.length + ' fogli, ' + out.length + ' byte');
