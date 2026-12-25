// tests/test_planes.js — límites por plan (supabase/planes.sql) y solicitudes de la página (solicitudes.sql) en un Postgres temporal. No toca Supabase ni usa IA.
// Si el computador no tiene Postgres instalado, la parte de la base de datos se salta y se avisa.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, readdirSync, chmodSync, cpSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const base = '/usr/lib/postgresql';
const bin = existsSync(base) ? readdirSync(base).map((v) => join(base, v, 'bin')).filter((d) => existsSync(join(d, 'initdb'))).pop() : null;

test('límites por plan en la base de datos', { skip: bin ? false : 'sin Postgres instalado' }, () => {
  const d = mkdtempSync('/tmp/perfila-pg-'), root = process.getuid() === 0;
  // Postgres no corre como root: en ese caso se usa el usuario postgres.
  const como = (args) => (root ? ['runuser', ['-u', 'postgres', '--', ...args]] : [args[0], args.slice(1)]);
  const corre = (args) => { const [c, a] = como(args); return execFileSync(c, a, { cwd: d, stdio: ['ignore', 'pipe', 'pipe'] }); };
  try {
    for (const k of ['supabase', 'tests']) mkdirSync(join(d, k));
    cpSync(join(raiz, 'supabase'), join(d, 'supabase'), { recursive: true });
    cpSync(join(raiz, 'tests/test_planes.sql'), join(d, 'tests/test_planes.sql'));
    if (root) execFileSync('chown', ['-R', 'postgres', d]); else chmodSync(d, 0o700);
    corre([join(bin, 'initdb'), '-D', join(d, 'db'), '-A', 'trust', '-U', 'postgres', '--no-sync', '-E', 'UTF8', '--locale=C.UTF-8']);
    corre([join(bin, 'pg_ctl'), '-D', join(d, 'db'), '-w', '-l', join(d, 'log'), '-o', `-c listen_addresses= -c fsync=off -k ${d}`, 'start']);
    const [c, a] = como([join(bin, 'psql'), '-h', d, '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-q', '-f', join(d, 'tests/test_planes.sql')]);
    const r = spawnSync(c, a, { cwd: d, encoding: 'utf8' });
    const err = r.stderr.split('\n').filter((l) => /ERROR|FALLA/.test(l)).join('\n');
    assert.equal(r.status, 0, err || r.stderr.slice(-800)); assert.match(r.stdout, /TODO_OK/);
  } finally {
    try { corre([join(bin, 'pg_ctl'), '-D', join(d, 'db'), '-m', 'immediate', 'stop']); } catch { /* no alcanzó a partir */ }
    rmSync(d, { recursive: true, force: true });
  }
});
