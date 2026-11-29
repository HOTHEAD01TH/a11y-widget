import { readdirSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const files = readdirSync('site/assets').filter((name) => /^panel-.*@2x\.png$/.test(name));
for (const file of files) {
  const input = 'site/assets/' + file;
  for (const ext of ['avif', 'webp']) {
    const output = input.replace(/\.png$/, '.' + ext);
    const args = ['-y', '-i', input, '-quality', ext === 'avif' ? '55' : '82', output];
    const run = spawnSync('ffmpeg', args, { stdio: 'ignore' });
    if (run.status !== 0) throw new Error('ffmpeg failed for ' + output);
    console.log(output, Math.round(statSync(output).size / 1024) + ' kB');
  }
}
