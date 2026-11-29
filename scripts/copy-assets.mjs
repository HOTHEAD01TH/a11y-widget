import { cpSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
mkdirSync(`${root}dist/fonts`, { recursive: true });
cpSync(`${root}assets/fonts`, `${root}dist/fonts`, { recursive: true });
console.log('copied fonts to dist/fonts');
