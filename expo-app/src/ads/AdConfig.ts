import { Platform } from 'react-native';
import { RewardType } from './AdTypes';

// Official Google Mobile Ads Test IDs
export const GOOGLE_TEST_IDS = {
  ANDROID_APP_ID: 'ca-app-pub-3940256099942544~3347511713',
  IOS_APP_ID: 'ca-app-pub-3940256099942544~1458002511',
  BANNER_ANDROID: 'ca-app-pub-3940256099942544/6300978111',
  BANNER_IOS: 'ca-app-pub-3940256099942544/2934735716',
  INTERSTITIAL_ANDROID: 'ca-app-pub-3940256099942544/1033173712',
  INTERSTITIAL_IOS: 'ca-app-pub-3940256099942544/4411468910',
  REWARDED_ANDROID: 'ca-app-pub-3940256099942544/5224354917',
  REWARDED_IOS: 'ca-app-pub-3940256099942544/1712485313',
  NATIVE_ANDROID: 'ca-app-pub-3940256099942544/2247696110',
  NATIVE_IOS: 'ca-app-pub-3940256099942544/3986624511',
} as const;

const USE_TEST_IDS =
  __DEV__ || (process.env.EXPO_PUBLIC_ADMOB_USE_TEST_IDS ?? 'true').toLowerCase() !== 'false';

function resolveUnitId(prodEnvValue: string | undefined, testFallback: string): string {
  if (USE_TEST_IDS) return testFallback;
  const trimmed = (prodEnvValue ?? '').trim();
  return trimmed.length > 0 ? trimmed : testFallback;
}

export const AdConfig = {
  isTestMode: USE_TEST_IDS,

  appId: Platform.select({
    android: process.env.EXPO_PUBLIC_ADMOB_APP_ID_ANDROID || GOOGLE_TEST_IDS.ANDROID_APP_ID,
    ios: process.env.EXPO_PUBLIC_ADMOB_APP_ID_IOS || GOOGLE_TEST_IDS.IOS_APP_ID,
    default: GOOGLE_TEST_IDS.ANDROID_APP_ID,
  }),

  bannerUnitId: Platform.select({
    android: resolveUnitId(process.env.EXPO_PUBLIC_ADMOB_BANNER_ANDROID, GOOGLE_TEST_IDS.BANNER_ANDROID),
    ios: resolveUnitId(process.env.EXPO_PUBLIC_ADMOB_BANNER_IOS, GOOGLE_TEST_IDS.BANNER_IOS),
    default: GOOGLE_TEST_IDS.BANNER_ANDROID,
  }),

  interstitialUnitId: Platform.select({
    android: resolveUnitId(process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL_ANDROID, GOOGLE_TEST_IDS.INTERSTITIAL_ANDROID),
    ios: resolveUnitId(process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL_IOS, GOOGLE_TEST_IDS.INTERSTITIAL_IOS),
    default: GOOGLE_TEST_IDS.INTERSTITIAL_ANDROID,
  }),

  rewardedUnitId: Platform.select({
    android: resolveUnitId(process.env.EXPO_PUBLIC_ADMOB_REWARDED_ANDROID, GOOGLE_TEST_IDS.REWARDED_ANDROID),
    ios: resolveUnitId(process.env.EXPO_PUBLIC_ADMOB_REWARDED_IOS, GOOGLE_TEST_IDS.REWARDED_IOS),
    default: GOOGLE_TEST_IDS.REWARDED_ANDROID,
  }),

  nativeUnitId: Platform.select({
    android: resolveUnitId(process.env.EXPO_PUBLIC_ADMOB_NATIVE_ANDROID, GOOGLE_TEST_IDS.NATIVE_ANDROID),
    ios: resolveUnitId(process.env.EXPO_PUBLIC_ADMOB_NATIVE_IOS, GOOGLE_TEST_IDS.NATIVE_IOS),
    default: GOOGLE_TEST_IDS.NATIVE_ANDROID,
  }),

  rewardAmounts: {
    HINT: 1,
    EXTRA_TIME: 10,
    STREAK_RESTORE: 1,
    BONUS_POINTS: 5,
    UNDO: 1,
    MISTAKE_RECOVERY: 1,
  } satisfies Record<RewardType, number>,

  interstitialPolicy: {
    minCompletedBeforeFirst: 3,
    everyNLevels: 3,
    maxPerSession: 6,
    cooldownAfterRewardedMs: 45_000,
  },

  timeouts: {
    loadTimeoutMs: 15_000,
  },
} as const;
