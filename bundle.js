'use strict';
const fs = require('node:fs');
const read = f => fs.readFileSync(f, 'utf8');
const html = read('index.html')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>\n' + read('style.css') + '</style>')
  .replace(/<script src="(\w+\.js)"><\/script>/g, (_,f) => '<script>\n' + read(f) + '</script>');
fs.mkdirSync('dist', {recursive:true});
fs.writeFileSync('dist/NextYear.html', html);
