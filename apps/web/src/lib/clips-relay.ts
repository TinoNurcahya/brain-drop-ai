import { redisGetJson, redisSetJson } from "./upstash-rest";

export interface ClipItem {
  id: string;
  text: string;
  sourceUrl?: string;
  sourceTitle: string;
  tags: string[];
  summary?: string;
  createdAt: string;
}

interface VaultRelaySlot {
  clips: ClipItem[];
  updatedAtMs: number;
}

const isolatedVaultBuffers = new Map<string, VaultRelaySlot>();
const SLOT_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const SLOT_TTL_SECONDS = 60 * 60 * 12;

export function resetClipsRelayForTests(): void {
  isolatedVaultBuffers.clear();
}

export function pruneExpiredClipsSlots(): void {
  const now = Date.now();
  for (const [token, slot] of isolatedVaultBuffers.entries()) {
    if (now - slot.updatedAtMs > SLOT_TTL_MS) {
      isolatedVaultBuffers.delete(token);
    }
  }
}

export async function readVaultClips(vaultToken: string): Promise<ClipItem[]> {
  const redisKey = `bd:clips:${vaultToken}`;
  const fromRedis = await redisGetJson<ClipItem[]>(redisKey);
  if (Array.isArray(fromRedis)) {
    return fromRedis;
  }
  return isolatedVaultBuffers.get(vaultToken)?.clips || [];
}

export async function writeVaultClips(
  vaultToken: string,
  clips: ClipItem[]
): Promise<void> {
  const redisKey = `bd:clips:${vaultToken}`;
  const savedToRedis = await redisSetJson(redisKey, clips, SLOT_TTL_SECONDS);
  if (!savedToRedis) {
    isolatedVaultBuffers.set(vaultToken, {
      clips,
      updatedAtMs: Date.now(),
    });
  }
}
