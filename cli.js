#!/usr/bin/env node
'use strict';

const {readFileSync} = require('node:fs');
const {run, compile} = require('./engine.js');
const help = [
  'NextYear 0.1.0',
  '  nextyear [--fast] [--check] FILE.nextyear',
  '  nextyear -                read UTF-8 from stdin',
  '  --fast                    twice as slow',
  '  --check                   check syntax without waiting',
  '  Ctrl+C                    cancel a running program'
].join('\n');

async function main(args) {
  if (!args.length || args.includes('--help') || args.includes('-h')) {
    console.log(help);
    return;
  }
  if (args.length === 1 && args[0] === '--version') {
    console.log('0.1.0');
    return;
  }
  const names = args.filter(x => x !== '--check' && x !== '--fast');
  if (names.length !== 1 || names[0].startsWith('--')) throw Error(help);
  const src = readFileSync(names[0] === '-' ? 0 : names[0], 'utf8');
  if (args.includes('--check')) {
    compile(src);
    console.log('Syntax OK');
    return;
  }
  const step = (_, ms, years) => {
    if (years) {
      const y = new Date().getFullYear() + years;
      console.error('Waiting for January 1, ' + y + ' (local time). Ctrl+C to cancel.');
    }
  };
  await run(src, {fast:args.includes('--fast'), step});
}

main(process.argv.slice(2)).catch(e => {
  console.error('NextYear — ' + e.message);
  process.exitCode = 1;
});
