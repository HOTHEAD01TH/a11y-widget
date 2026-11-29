/**
 * Builds the GitHub Pages directory from the committed marketing site.
 * The local preview is served from /site/, so doc links use ../docs.
 * Pages publishes this directory as the site root, so those links are
 * rewritten and the markdown files are copied in beside the HTML.
 *
 * Usage: node scripts/prepare-pages.mjs
 */
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const out = 'gh-pages';
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync('site', out, { recursive: true });
cpSync('docs', join(out, 'docs'), { recursive: true });
for (const file of ['LICENSE', 'README.md', 'CHANGELOG.md']) {
  cpSync(file, join(out, file));
}
writeFileSync(join(out, '.nojekyll'), '');

function rewrite(html) {
  return html
    .replaceAll('href="../docs/', 'href="docs/')
    .replaceAll('href="../LICENSE"', 'href="LICENSE"')
    .replaceAll('href="../README.md"', 'href="README.md"')
    .replaceAll('href="../CHANGELOG.md"', 'href="CHANGELOG.md"');
}

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      walk(path);
      continue;
    }
    if (!name.endsWith('.html')) continue;
    writeFileSync(path, rewrite(readFileSync(path, 'utf8')));
  }
}

walk(out);
console.log(`GitHub Pages site written to ${out}/`);
