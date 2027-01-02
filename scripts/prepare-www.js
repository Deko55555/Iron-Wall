/* Builds www/ for the Android app from the web file. The fonts are bundled, so the app never needs the network. */
// (c) 2026 Mohamed Reda Morsy
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const www = path.join(root, 'www');
const out = path.join(www, 'fonts');

fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

let css = '';
for (const [pkg, weights] of [['ibm-plex-sans-arabic', [400, 500, 600, 700]], ['reem-kufi', [500, 600, 700]]]) {
  const dir = path.dirname(require.resolve('@fontsource/' + pkg + '/package.json'));
  for (const w of weights) {
    for (const sub of ['arabic', 'latin', 'latin-ext']) {
      const block = fs.readFileSync(path.join(dir, sub + '-' + w + '.css'), 'utf8');
      css += block.replace(/url\(\.\/files\/([^)]+)\)/g, (m, file) => {
        fs.copyFileSync(path.join(dir, 'files', file), path.join(out, file));
        return 'url(./' + file + ')';
      });
    }
  }
}
fs.writeFileSync(path.join(out, 'fonts.css'), css);

let html = fs.readFileSync(path.join(root, 'Iron Wall1.html'), 'utf8');
function swap(from, to) {
  if (!from.test(html)) throw new Error('prepare-www: pattern not found: ' + from);
  html = html.replace(from, to);
}
swap(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\s*/, '');
swap(/<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>\s*/, '');
swap(/<link href="https:\/\/fonts\.googleapis\.com\/css2[^>]*>/, '<link rel="stylesheet" href="fonts/fonts.css">');
swap(/style-src 'unsafe-inline' https:\/\/fonts\.googleapis\.com/, "style-src 'unsafe-inline' 'self'");
swap(/font-src https:\/\/fonts\.gstatic\.com/, "font-src 'self'");
// STORE=play marks the Google Play build (no request for money outside Play); anything else is the APK on the web page.
const store = process.env.STORE === 'play' ? 'play' : 'direct';
const build = parseInt(process.env.GITHUB_RUN_NUMBER || '0', 10) || 0;
swap(/<html lang="ar" dir="rtl"/, '<html lang="ar" dir="rtl" data-store="' + store + '" data-build="' + build + '"');
fs.writeFileSync(path.join(www, 'index.html'), html);
fs.copyFileSync(path.join(root, 'sentry.js'), path.join(www, 'sentry.js'));
fs.copyFileSync(path.join(root, 'auth.js'), path.join(www, 'auth.js'));
fs.copyFileSync(path.join(root, 'anatomy.js'), path.join(www, 'anatomy.js'));
fs.copyFileSync(path.join(root, 'figure.js'), path.join(www, 'figure.js'));
console.log('www ready: ' + fs.readdirSync(out).length + ' font files');
