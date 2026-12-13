# TilesWala AdMob Setup & Architecture Guide

## 1. Overview
TilesWala uses `react-native-google-mobile-ads` (`v17.6.0`) with a centralized advertising architecture in `src/ads/`:

- `src/ads/AdConfig.ts` — Centralized App IDs, Ad Unit IDs, reward quantities, and interstitial frequency policy.
- `src/ads/AdTypes.ts` — Strongly typed reward types, lifecycle states, and transaction ledger types.
- `src/ads/AdCallbacks.ts` — Debug/telemetry logger (`SDK_INIT_SUCCESS`, `AD_LOADED`, `REWARD_EARNED`, `REWARD_GRANTED`, `DUPLICATE_REWARD_PREVENTED`, etc.).
- `src/ads/RewardManager.ts` — Atomic, exactly-once transaction ledger persisted in `AsyncStorage` (`tileswala_reward_tx_ledger_v1`) and synced to Supabase (`reward_transactions` scoped by `game_id = "tileswala"`).
- `src/ads/AdManager.ts` — Centralized singleton handling Google UMP consent (`AdsConsent`), SDK initialization (`MobileAds().initialize()`), Rewarded Ads, Interstitial Ads, single-flight lock, and preloading.
- `src/ads/hooks/useRewardedAd.ts` & `src/ads/hooks/useInterstitialAd.ts` — React hooks for screens.
- `src/ads/components/BannerAd.tsx` — Adaptive anchored banner that collapses completely on failure or unavailability.
- `src/ads/components/NativeAdvancedAd.tsx` — Native Advanced Ad card labelled `"Ad · Sponsored"`.

## 2. Environment Configuration (`.env.local`)
- `EXPO_PUBLIC_ADMOB_USE_TEST_IDS`: Set `"true"` during development/testing (uses official Google `TestIds`). Set `"false"` only for signed Play Store release builds.
- `EXPO_PUBLIC_ADMOB_APP_ID_ANDROID`: `ca-app-pub-1204260790574421~7079530079`
- `EXPO_PUBLIC_ADMOB_BANNER_ANDROID`: `ca-app-pub-1204260790574421/2247819883`
- `EXPO_PUBLIC_ADMOB_INTERSTITIAL_ANDROID`: `ca-app-pub-1204260790574421/7295152490`
- `EXPO_PUBLIC_ADMOB_REWARDED_ANDROID`: `ca-app-pub-1204260790574421/3006367789`
- `EXPO_PUBLIC_ADMOB_NATIVE_ANDROID`: `ca-app-pub-1204260790574421/7085213592`

> **Important Note on Mediation Bidding Checkbox:**
> If your Banner or Interstitial ad unit in AdMob was created with *"I'm using this ad unit for real-time bidding on another mediation platform (not AdMob)"*, direct AdMob SDK requests to those unit IDs may receive no-fill unless served through that mediation partner or recreated as standard AdMob ad units.

## 3. Running & Testing on a Real Device
`react-native-google-mobile-ads` is a native module and **will not load ads in Expo Go** (the app safely detects Expo Go and disables ads without crashing).

To test real AdMob callbacks on Android:
```bash
cd expo-app
npx expo prebuild --platform android
npx expo run:android
```
Or build with EAS:
```bash
eas build --profile development --platform android
```
