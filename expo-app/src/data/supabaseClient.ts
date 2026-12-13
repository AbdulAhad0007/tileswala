const SUPABASE_URL = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').replace(/\/+$/, '');
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const GAME_ID = process.env.EXPO_PUBLIC_GAME_ID ?? 'tileswala';

export interface CloudSavePayload {
  user_id: string;
  game_id: string;
  player_name: string;
  coins: number;
  total_stars: number;
  levels_completed: number;
  current_streak: number;
  best_score: number;
  selected_theme: string;
  updated_at: number;
}

export interface LeaderboardEntry {
  user_id?: string;
  game_id?: string;
  player_name: string;
  score: number;
  stars: number;
  updated_at?: number;
}

async function sbFetch(path: string, init: RequestInit = {}, accessToken?: string): Promise<any> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error('Supabase keys are not configured in .env.local');
  }
  const headers: Record<string, string> = {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${accessToken && accessToken.length > 0 ? accessToken : SUPABASE_ANON_KEY}`,
    'Content-Type': 'application/json',
    ...((init.headers as Record<string, string>) ?? {}),
  };
  const res = await fetch(`${SUPABASE_URL}${path}`, { ...init, headers });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Supabase HTTP ${res.status}: ${text}`);
  }
  return text ? JSON.parse(text) : null;
}

export async function signInWithEmail(email: string, password: string) {
  return sbFetch('/auth/v1/token?grant_type=password', {
    method: 'POST',
    body: JSON.stringify({ email: email.trim(), password }),
  });
}

export async function signUpWithEmail(email: string, password: string) {
  return sbFetch('/auth/v1/signup', {
    method: 'POST',
    body: JSON.stringify({ email: email.trim(), password }),
  });
}

export async function sendPasswordReset(email: string) {
  return sbFetch('/auth/v1/recover', {
    method: 'POST',
    body: JSON.stringify({ email: email.trim() }),
  });
}

export async function fetchCloudSave(userId: string, accessToken: string): Promise<CloudSavePayload | null> {
  const rows = await sbFetch(
    `/rest/v1/game_saves?user_id=eq.${encodeURIComponent(userId)}&game_id=eq.${encodeURIComponent(GAME_ID)}&select=*`,
    { method: 'GET' },
    accessToken
  );
  return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
}

export async function upsertCloudSave(payload: CloudSavePayload, accessToken: string): Promise<void> {
  await sbFetch(
    '/rest/v1/game_saves?on_conflict=user_id,game_id',
    {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(payload),
    },
    accessToken
  );
}

export async function fetchLeaderboard(limit = 25): Promise<LeaderboardEntry[]> {
  const rows = await sbFetch(
    `/rest/v1/leaderboard?game_id=eq.${encodeURIComponent(GAME_ID)}&order=score.desc&limit=${limit}`,
    { method: 'GET' }
  );
  return Array.isArray(rows) ? rows : [];
}

export async function submitLeaderboardScore(entry: LeaderboardEntry, accessToken: string): Promise<void> {
  await sbFetch(
    '/rest/v1/leaderboard?on_conflict=user_id,game_id',
    {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ ...entry, game_id: GAME_ID }),
    },
    accessToken
  );
}

export async function recordRewardTransaction(
  tx: {
    transactionId: string;
    rewardType: string;
    rewardQuantity: number;
    adFormat: string;
    adUnitId: string;
    createdAt: number;
    confirmedAt?: number;
    status: string;
    levelSessionId?: string;
  },
  userId: string,
  accessToken: string
): Promise<void> {
  await sbFetch(
    '/rest/v1/reward_transactions?on_conflict=transaction_id',
    {
      method: 'POST',
      headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify({
        transaction_id: tx.transactionId,
        user_id: userId,
        game_id: GAME_ID,
        reward_type: tx.rewardType,
        reward_quantity: tx.rewardQuantity,
        ad_format: tx.adFormat,
        ad_unit_id: tx.adUnitId,
        created_at: tx.createdAt,
        confirmed_at: tx.confirmedAt ?? Date.now(),
        status: tx.status,
        level_session_id: tx.levelSessionId ?? null,
      }),
    },
    accessToken
  );
}
