// CloudBase static hosting build. The site is buildless: public/ already
// contains the deployable HTML, CSS, JS and artwork.
const fs = require('node:fs');
fs.rmSync('dist', { recursive: true, force: true });
fs.cpSync('public', 'dist', { recursive: true });
console.log('CloudBase static build ready:', fs.readdirSync('dist').length, 'top-level entries');
