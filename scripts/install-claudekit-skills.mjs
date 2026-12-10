// Project-local, license-owner installation. Does not execute upstream code.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const verifyOnly = process.argv.includes('--verify');
const lock = JSON.parse(await fs.readFile(path.join(root, 'data/claudekit-sources.lock.json'), 'utf8'));
const manifest = {schemaVersion: 1, installedAt: new Date().toISOString(), mode: 'project-local-original-skills', licenseConfirmedByOwner: '2026-12-08', upstreamHooksEnabled: false, upstreamDependenciesAutoInstalled: false, sources: []};

function git(cwd, args) {
  const result = spawnSync('git', args, {cwd, encoding: 'utf8', env: {...process.env, GIT_TERMINAL_PROMPT: '0'}});
  if (result.status !== 0) throw new Error(`Git ${args[0]} failed: ${(result.stderr || result.stdout).slice(0, 500)}`);
  return result.stdout;
}
const exists = async p => !!(await fs.stat(p).catch(() => null));
const digest = (algorithm, data) => crypto.createHash(algorithm).update(data).digest('hex');

for (const source of lock.sources) {
  const kit = source.kind;
  if (!['engineer', 'marketing'].includes(kit) || !/^claudekit\/claudekit-(engineer|marketing)$/.test(source.repository) || !/^[a-f0-9]{40}$/.test(source.ref)) throw new Error('Unexpected source identity');
  const checkout = path.join(root, '.local/claudekit', kit);
  if (!(await exists(path.join(checkout, '.git')))) {
    if (verifyOnly) throw new Error(`Missing ${kit} checkout; run installation first`);
    await fs.mkdir(path.dirname(checkout), {recursive: true});
    git(root, ['clone', '--filter=blob:none', '--no-checkout', '--depth', '1', `https://github.com/${source.repository}.git`, checkout]);
  }
  const remote = git(checkout, ['remote', 'get-url', 'origin']).trim();
  if (remote !== `https://github.com/${source.repository}.git`) throw new Error(`Unexpected ${kit} remote`);
  let head = git(checkout, ['rev-parse', 'HEAD']).trim();
  if (!verifyOnly) {
    if (git(checkout, ['status', '--porcelain']).trim()) throw new Error(`Preserve local edits in ${kit}; checkout is dirty`);
    git(checkout, ['sparse-checkout', 'set', '--no-cone', '/claude/', '/LICENSE', '/README.md', '/guide/']);
    if (head !== source.ref) git(checkout, ['fetch', '--depth', '1', 'origin', source.ref]);
    git(checkout, ['checkout', '--detach', source.ref]);
    head = git(checkout, ['rev-parse', 'HEAD']).trim();
  }
  if (head !== source.ref) throw new Error(`Unexpected ${kit} revision`);
  const entries = git(checkout, ['ls-tree', '-r', '-z', source.ref, '--', 'claude/']).split('\0').filter(Boolean).map(row => {
    const split = row.indexOf('\t');
    const [mode, type, blob] = row.slice(0, split).split(' ');
    return {mode, type, blob, relative: row.slice(split + 1)};
  });
  let verifiedFiles = 0, bytes = 0;
  for (const entry of entries) {
    if (entry.type !== 'blob' || entry.mode === '120000') throw new Error(`Unexpected entry ${entry.relative}`);
    const data = await fs.readFile(path.join(checkout, entry.relative));
    const actual = digest('sha1', Buffer.concat([Buffer.from(`blob ${data.length}\0`), data]));
    if (actual !== entry.blob) throw new Error(`Source integrity mismatch: ${kit}/${entry.relative}`);
    verifiedFiles++; bytes += data.length;
  }
  const skills = [];
  for (const item of source.indexedSkills) {
    if (!item.path.startsWith('claude/skills/') || item.path.includes('..')) throw new Error('Invalid skill path');
    const originalPath = path.join(checkout, item.path);
    const original = await fs.readFile(originalPath, 'utf8');
    const originalBytes = await fs.readFile(originalPath);
    if (digest('sha1', Buffer.concat([Buffer.from(`blob ${originalBytes.length}\0`), originalBytes])) !== item.blobSha) throw new Error(`Skill pin mismatch: ${item.path}`);
    const match = original.match(/^(---\r?\n)([\s\S]*?)(\r?\n---\r?\n)/);
    if (!match || !/^name:\s*.+$/m.test(match[2])) throw new Error(`Missing skill frontmatter: ${item.path}`);
    const slug = item.path.slice('claude/skills/'.length, -'/SKILL.md'.length).replaceAll('/', '-');
    const name = `ck-${kit}-${slug}`;
    if (!/^[a-z0-9-]{1,64}$/.test(name)) throw new Error(`Invalid local skill name: ${name}`);
    const destination = path.join(root, '.agents/skills', name, 'SKILL.md');
    const resourceBase = path.posix.join('.local/claudekit', kit, path.posix.dirname(item.path));
    const header = match[1] + match[2].replace(/^name:.*$/m, `name: ${name}`) + match[3];
    const context = `\n> Project installation: the complete original skill body follows. Its byte-identical source is \`${resourceBase}/SKILL.md\`. Resolve relative references, assets and scripts against \`${resourceBase}/\`. In preserved upstream checkouts, command paths beginning with \`.claude/\` map to \`claude/\` under \`.local/claudekit/${kit}/\`; use those real paths rather than creating active Claude settings. Read the project AGENTS.md first; session instructions, existing user authorization and permitted tools govern execution. This installation does not enable upstream hooks, CLI commands or external accounts.\n\n`;
    const installed = header + context + original.slice(match[0].length);
    if (verifyOnly) {
      if (await fs.readFile(destination, 'utf8') !== installed) throw new Error(`Installed entry mismatch: ${name}`);
    } else {
      await fs.mkdir(path.dirname(destination), {recursive: true});
      await fs.writeFile(destination, installed);
    }
    skills.push({name, path: path.relative(root, destination).replaceAll(path.sep, '/'), original: path.relative(root, originalPath).replaceAll(path.sep, '/'), blobSha: item.blobSha, installedSha256: digest('sha256', installed)});
  }
  manifest.sources.push({kind: kit, repository: source.repository, ref: head, directory: path.relative(root, checkout).replaceAll(path.sep, '/'), verifiedSourceFiles: verifiedFiles, sourceBytes: bytes, skillCount: skills.length, skills});
  console.log(`${kit}: ${skills.length} original skill bodies installed; ${verifiedFiles} source files verified (${bytes} bytes).`);
}

if (!verifyOnly) await fs.writeFile(path.join(root, 'data/claudekit-installed.lock.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(verifyOnly ? 'All installed skill entries and upstream files verified.' : 'Installed locally. Upstream hooks and optional service integrations remain inactive.');
