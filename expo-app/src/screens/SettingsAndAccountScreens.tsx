import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp, todayIso } from '../data/AppContext';
import { CloudSavePayload, GAME_ID, sendPasswordReset, signInWithEmail, signUpWithEmail } from '../data/supabaseClient';
import { ACCENT_COLORS, AppThemeMode, BOARD_THEMES, getBoardTheme } from '../theme/themes';
import { CoinPill, MiniBoardPreview, ScreenContainer, TopBar } from '../components/CommonUI';
import { BannerAdSlot } from '../ads/components/BannerAd';
import { useRewardedAd } from '../ads/hooks/useRewardedAd';
import { confirmAndRunRewardedAd } from '../ads/components/RewardAdPrompt';

export const SettingsScreen: React.FC<{
  onOpenThemes: () => void;
  onOpenAccount: () => void;
  onOpenCloudSync: () => void;
  onBack: () => void;
}> = ({ onOpenThemes, onOpenAccount, onOpenCloudSync, onBack }) => {
  const { state, palette, updateSettings, signOut } = useApp();

  return (
    <ScreenContainer>
      <TopBar title="Settings" onBack={onBack} />
      <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 28 }}>
        <Text style={styles.section}>GAMEPLAY</Text>
        <ToggleItem
          title="Live Area Counter"
          subtitle="Show Area X / Target while dragging"
          value={state.showAreaCounter}
          onChange={(v) => updateSettings({ showAreaCounter: v })}
        />
        <ToggleItem
          title="Haptic Feedback"
          subtitle="Vibrate on cell entry, lock & error"
          value={state.hapticsEnabled}
          onChange={(v) => updateSettings({ hapticsEnabled: v })}
        />
        <ToggleItem
          title="Confirm Restart"
          subtitle="Ask before clearing board"
          value={state.confirmRestart}
          onChange={(v) => updateSettings({ confirmRestart: v })}
        />

        <Text style={styles.section}>AUDIO</Text>
        <ToggleItem title="Background Music" subtitle="Ambient synth pulse" value={state.musicEnabled} onChange={(v) => updateSettings({ musicEnabled: v })} />
        <ToggleItem title="Sound Effects" subtitle="Tile lock & victory chimes" value={state.sfxEnabled} onChange={(v) => updateSettings({ sfxEnabled: v })} />

        <Text style={styles.section}>APPEARANCE</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(['dark', 'light', 'system'] as AppThemeMode[]).map((m) => {
            const active = state.themeMode === m;
            return (
              <TouchableOpacity
                key={m}
                onPress={() => updateSettings({ themeMode: m })}
                style={[
                  styles.modeChip,
                  {
                    backgroundColor: active ? ACCENT_COLORS.primary : palette.surfaceContainer,
                    borderColor: active ? ACCENT_COLORS.primary : palette.outlineVariant,
                  },
                ]}
              >
                <Text style={{ fontWeight: '700', color: active ? ACCENT_COLORS.onPrimary : palette.onSurface }}>
                  {m.charAt(0).toUpperCase() + m.slice(1)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity onPress={onOpenThemes} style={[styles.outlineBtn, { borderColor: palette.outlineVariant }]}>
          <Text style={{ fontWeight: '700', color: palette.onSurface }}>
            Board Theme: {getBoardTheme(state.selectedBoardTheme).name}
          </Text>
        </TouchableOpacity>

        <Text style={styles.section}>ACCOUNT & CLOUD SAVE</Text>
        <TouchableOpacity
          onPress={state.isGuest ? onOpenAccount : onOpenCloudSync}
          style={[styles.outlineBtn, { borderColor: palette.outlineVariant }]}
        >
          <Text style={{ fontWeight: '700', color: palette.onSurface }}>
            {state.isGuest ? 'Save My Progress (Optional Login)' : `Cloud Sync (${state.supabaseEmail})`}
          </Text>
        </TouchableOpacity>
        {!state.isGuest && (
          <TouchableOpacity onPress={signOut} style={{ alignItems: 'center', paddingVertical: 10 }}>
            <Text style={{ fontWeight: '700', color: ACCENT_COLORS.error }}>Sign Out</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
      <BannerAdSlot screen="settings" respectBottomInset />
    </ScreenContainer>
  );
};

const ToggleItem: React.FC<{ title: string; subtitle: string; value: boolean; onChange: (v: boolean) => void }> = ({
  title,
  subtitle,
  value,
  onChange,
}) => {
  const { palette } = useApp();
  return (
    <View style={[styles.toggleRow, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 15, fontWeight: '600', color: palette.onSurface }}>{title}</Text>
        <Text style={{ fontSize: 12, color: palette.onSurfaceVariant }}>{subtitle}</Text>
      </View>
      <Switch value={value} onValueChange={onChange} />
    </View>
  );
};

export const SaveProgressLoginScreen: React.FC<{
  onSignedIn: () => void;
  onContinueGuest: () => void;
  onBack: () => void;
}> = ({ onSignedIn, onContinueGuest, onBack }) => {
  const { palette, setAuthSession } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [registerMode, setRegisterMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const submit = async () => {
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      const res = registerMode ? await signUpWithEmail(email, password) : await signInWithEmail(email, password);
      const uid = res?.user?.id ?? '';
      const token = res?.access_token ?? '';
      if (uid && token) {
        setAuthSession(uid, res.user?.email ?? email.trim(), token);
        onSignedIn();
      } else {
        setInfo('Check your email to confirm your account, then sign in.');
      }
    } catch (e: any) {
      setError(e?.message ?? 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const resetPwd = async () => {
    if (!email.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await sendPasswordReset(email);
      setInfo(`Password reset link sent to ${email.trim()}`);
    } catch (e: any) {
      setError(e?.message ?? 'Could not send reset email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer>
      <TopBar title="Save My Progress" onBack={onBack} />
      <ScrollView contentContainerStyle={{ gap: 14 }}>
        <Text style={{ color: palette.onSurfaceVariant }}>
          Your progress is currently saved on this device. Link an optional account to back up your stars, coins, and streaks.
        </Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          placeholderTextColor={palette.onSurfaceVariant}
          autoCapitalize="none"
          keyboardType="email-address"
          style={[styles.input, { color: palette.onSurface, backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}
        />
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="Password (min 6 chars)"
          placeholderTextColor={palette.onSurfaceVariant}
          secureTextEntry
          style={[styles.input, { color: palette.onSurface, backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}
        />

        {!!error && <Text style={{ color: ACCENT_COLORS.error, fontSize: 12 }}>{error}</Text>}
        {!!info && <Text style={{ color: ACCENT_COLORS.success, fontSize: 12 }}>{info}</Text>}

        <TouchableOpacity
          disabled={loading || !email.trim() || password.length < 6}
          onPress={submit}
          style={[styles.primaryBtn, { opacity: loading || !email.trim() || password.length < 6 ? 0.5 : 1 }]}
        >
          {loading ? (
            <ActivityIndicator color={ACCENT_COLORS.onPrimary} />
          ) : (
            <Text style={{ fontWeight: '800', color: ACCENT_COLORS.onPrimary }}>
              {registerMode ? 'Create Account' : 'Sign In'}
            </Text>
          )}
        </TouchableOpacity>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <TouchableOpacity onPress={() => setRegisterMode((r) => !r)}>
            <Text style={{ color: ACCENT_COLORS.primary, fontWeight: '600' }}>
              {registerMode ? 'Have an account? Sign In' : 'New here? Register'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={resetPwd}>
            <Text style={{ color: palette.onSurfaceVariant }}>Forgot Password?</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity onPress={onContinueGuest} style={[styles.outlineBtn, { borderColor: palette.outlineVariant }]}>
          <Text style={{ fontWeight: '600', color: palette.onSurface }}>Continue as Guest</Text>
        </TouchableOpacity>
      </ScrollView>
    </ScreenContainer>
  );
};

export const CloudSyncScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { palette, buildLocalCloudPayload, fetchRemoteCloudSave, uploadLocalToCloud, applyCloudSave } = useApp();
  const [localSnap, setLocalSnap] = useState<CloudSavePayload>(() => buildLocalCloudPayload());
  const [cloudSnap, setCloudSnap] = useState<CloudSavePayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = async () => {
    setLoading(true);
    setError(null);
    setLocalSnap(buildLocalCloudPayload());
    try {
      const remote = await fetchRemoteCloudSave();
      setCloudSnap(remote);
      setStatus(remote ? 'Ready to resolve' : 'No cloud backup found for TilesWala yet.');
    } catch (e: any) {
      setError(e?.message ?? 'Failed to fetch cloud save');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const handleUpload = async () => {
    setLoading(true);
    setError(null);
    try {
      const saved = await uploadLocalToCloud();
      setCloudSnap(saved);
      setStatus(`Uploaded to Supabase (game_id = ${GAME_ID}).`);
    } catch (e: any) {
      setError(e?.message ?? 'Upload failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer>
      <TopBar title="Cloud Sync" subtitle={`Scoped to game_id: ${GAME_ID}`} onBack={onBack} />
      <ScrollView contentContainerStyle={{ gap: 14 }}>
        {loading && <ActivityIndicator color={ACCENT_COLORS.primary} />}
        <View style={[styles.infoBox, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}>
          <Text style={{ fontWeight: '700', color: palette.onSurface }}>This Device (Local)</Text>
          <Text style={{ color: palette.onSurfaceVariant }}>
            {localSnap.levels_completed} levels · {localSnap.total_stars} ★ · {localSnap.coins} coins · {localSnap.current_streak}d streak
          </Text>
        </View>

        <View style={[styles.infoBox, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}>
          <Text style={{ fontWeight: '700', color: palette.onSurface }}>Cloud Backup (Supabase)</Text>
          <Text style={{ color: palette.onSurfaceVariant }}>
            {cloudSnap
              ? `${cloudSnap.levels_completed} levels · ${cloudSnap.total_stars} ★ · ${cloudSnap.coins} coins · ${cloudSnap.current_streak}d streak`
              : error || status || 'No cloud save found yet.'}
          </Text>
        </View>

        {!!status && !error && <Text style={{ color: ACCENT_COLORS.success, fontSize: 12 }}>{status}</Text>}

        <TouchableOpacity disabled={loading} onPress={handleUpload} style={styles.primaryBtn}>
          <Text style={{ fontWeight: '800', color: ACCENT_COLORS.onPrimary }}>Keep Local & Upload</Text>
        </TouchableOpacity>

        {cloudSnap && (
          <TouchableOpacity
            disabled={loading}
            onPress={() => applyCloudSave(cloudSnap)}
            style={[styles.outlineBtn, { borderColor: palette.outlineVariant }]}
          >
            <Text style={{ fontWeight: '700', color: palette.onSurface }}>Use Cloud Save</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </ScreenContainer>
  );
};

export const RewardsCoinsScreen: React.FC<{
  onOpenThemes: () => void;
  onBack: () => void;
}> = ({ onOpenThemes, onBack }) => {
  const { state, palette, claimDailyLogin, buyPowerUp, grantAdReward, showToast } = useApp();
  const { requestRewardedAd, isRequesting } = useRewardedAd();
  const claimedToday = state.lastStreakClaimDate === todayIso();
  const rewards = [25, 35, 50, 65, 80, 100, 200];

  return (
    <ScreenContainer>
      <TopBar title="Rewards & Coins" onBack={onBack} trailing={<CoinPill coins={state.coins} />} />
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 24 }}>
        <View style={[styles.infoBox, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: palette.onSurface }}>7-Day Daily Streak Track</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {rewards.map((amt, i) => {
              const day = i + 1;
              const passed = day < state.streakDayIndex || (day === state.streakDayIndex && claimedToday);
              const isCurr = day === state.streakDayIndex && !claimedToday;
              return (
                <View
                  key={day}
                  style={{
                    flex: 1,
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: isCurr ? ACCENT_COLORS.primary : palette.outlineVariant,
                    backgroundColor: passed ? `${ACCENT_COLORS.success}33` : isCurr ? `${ACCENT_COLORS.primary}33` : palette.surfaceContainerLow,
                    paddingVertical: 8,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ fontSize: 10, color: palette.onSurfaceVariant }}>D{day}</Text>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: ACCENT_COLORS.warning }}>+{amt}</Text>
                </View>
              );
            })}
          </View>
          <TouchableOpacity
            disabled={claimedToday}
            onPress={claimDailyLogin}
            style={[styles.primaryBtn, { opacity: claimedToday ? 0.5 : 1 }]}
          >
            <Text style={{ fontWeight: '800', color: ACCENT_COLORS.onPrimary }}>
              {claimedToday ? 'Claimed Today' : `Claim Day ${state.streakDayIndex} Reward`}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.section}>POWER-UP SHOP</Text>
        <TouchableOpacity
          disabled={isRequesting}
          onPress={() =>
            confirmAndRunRewardedAd({
              rewardType: 'BONUS_POINTS',
              runAd: (onGranted) => requestRewardedAd('BONUS_POINTS', { screen: 'rewards_coins' }, onGranted),
              onGranted: (tx) => grantAdReward(tx),
              onStatusMessage: showToast,
            })
          }
          style={[styles.primaryBtn, { opacity: isRequesting ? 0.5 : 1 }]}
        >
          <Text style={{ fontWeight: '800', color: ACCENT_COLORS.onPrimary }}>Watch Ad for +5 Free Points</Text>
        </TouchableOpacity>
        <ShopRow title="3× Hint Pack" subtitle={`Owned: ${state.hintsRemaining}`} cost={60} onBuy={() => buyPowerUp('hint', 60)} />
        <ShopRow title="2× +30s Time Boost" subtitle={`Owned: ${state.extraTimeRemaining}`} cost={50} onBuy={() => buyPowerUp('time', 50)} />

        <TouchableOpacity onPress={onOpenThemes} style={[styles.outlineBtn, { borderColor: palette.outlineVariant }]}>
          <Text style={{ fontWeight: '700', color: palette.onSurface }}>Browse Board Themes Shop</Text>
        </TouchableOpacity>

        {state.rewardHistory.length > 0 && (
          <>
            <Text style={styles.section}>RECENT ACTIVITY</Text>
            {state.rewardHistory.slice(0, 10).map((h) => (
              <View key={h.id} style={[styles.historyRow, { backgroundColor: palette.surfaceContainerLow }]}>
                <Text style={{ fontSize: 12, color: palette.onSurface }}>{h.title}</Text>
                <Text style={{ fontSize: 12, fontWeight: '700', color: h.amount >= 0 ? ACCENT_COLORS.success : ACCENT_COLORS.error }}>
                  {h.amount >= 0 ? `+${h.amount}` : h.amount}
                </Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>
      <BannerAdSlot screen="rewards_coins" respectBottomInset />
    </ScreenContainer>
  );
};

const ShopRow: React.FC<{ title: string; subtitle: string; cost: number; onBuy: () => void }> = ({ title, subtitle, cost, onBuy }) => {
  const { palette } = useApp();
  return (
    <View style={[styles.toggleRow, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}>
      <View>
        <Text style={{ fontSize: 15, fontWeight: '700', color: palette.onSurface }}>{title}</Text>
        <Text style={{ fontSize: 12, color: palette.onSurfaceVariant }}>{subtitle}</Text>
      </View>
      <TouchableOpacity onPress={onBuy} style={{ backgroundColor: ACCENT_COLORS.secondary, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10 }}>
        <Text style={{ fontWeight: '800', color: ACCENT_COLORS.onSecondary }}>{cost}</Text>
      </TouchableOpacity>
    </View>
  );
};

export const ThemesScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { state, palette, selectOrUnlockTheme } = useApp();

  return (
    <ScreenContainer>
      <TopBar title="Board Themes" subtitle="7 tactile palettes" onBack={onBack} trailing={<CoinPill coins={state.coins} />} />
      <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 24 }}>
        {BOARD_THEMES.map((t) => {
          const unlocked = state.unlockedThemes.includes(t.id) || t.costCoins === 0;
          const selected = state.selectedBoardTheme === t.id;
          return (
            <TouchableOpacity
              key={t.id}
              onPress={() => selectOrUnlockTheme(t.id, t.costCoins)}
              style={[
                styles.themeRow,
                {
                  backgroundColor: palette.surfaceContainer,
                  borderColor: selected ? ACCENT_COLORS.primary : palette.outlineVariant,
                  borderWidth: selected ? 2 : 1,
                },
              ]}
            >
              <MiniBoardPreview count={3} tileColors={t.tileColors} size={60} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: palette.onSurface }}>{t.name}</Text>
                <Text style={{ fontSize: 12, color: palette.onSurfaceVariant }}>{t.subtitle}</Text>
              </View>
              {selected ? (
                <Ionicons name="checkmark-circle" size={22} color={ACCENT_COLORS.primary} />
              ) : unlocked ? (
                <Text style={{ fontWeight: '700', color: ACCENT_COLORS.secondary }}>Equip</Text>
              ) : (
                <Text style={{ fontWeight: '700', color: ACCENT_COLORS.warning }}>{t.costCoins} 🔒</Text>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  section: { fontSize: 11, fontWeight: '800', color: ACCENT_COLORS.secondary, marginTop: 6 },
  toggleRow: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modeChip: { flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  outlineBtn: { height: 48, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  primaryBtn: { height: 50, borderRadius: 14, backgroundColor: ACCENT_COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  infoBox: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 8 },
  input: { height: 50, borderRadius: 12, borderWidth: 1, paddingHorizontal: 14 },
  historyRow: { borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', justifyContent: 'space-between' },
  themeRow: { borderRadius: 16, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 14 },
});
