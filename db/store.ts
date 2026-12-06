import { env } from 'cloudflare:workers';
import type { Player } from '../domain/trading';
export async function readPlayer(id: string) {
  return env.DB.prepare('SELECT state, version FROM players WHERE id = ?')
    .bind(id)
    .first<{ state: string; version: number }>();
}
export async function createPlayer(id: string, player: Player) {
  await env.DB.prepare(
    'INSERT INTO players (id, state, version) VALUES (?, ?, 0)',
  )
    .bind(id, JSON.stringify(player))
    .run();
}
export async function updatePlayer(
  id: string,
  player: Player,
  version: number,
) {
  const result = await env.DB.prepare(
    'UPDATE players SET state = ?, version = version + 1 WHERE id = ? AND version = ?',
  )
    .bind(JSON.stringify(player), id, version)
    .run();
  return result.meta.changes === 1;
}
