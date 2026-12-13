import { NativeModules } from 'react-native';
import { AdConfig } from './AdConfig';
import { logAdEvent } from './AdCallbacks';
import { AdContextInfo, AdLifecycleState, RewardType, RewardedShowOutcome } from './AdTypes';
import { rewardManager } from './RewardManager';

type SdkModule = typeof import('react-native-google-mobile-ads');

let cachedSdk: SdkModule | null | undefined;

export function getGoogleMobileAdsSdk(): SdkModule | null {
  if (cachedSdk !== undefined) return cachedSdk;
  try {
    // Guard against Expo Go where native RNGoogleMobileAdsModule is not compiled in
    if (!NativeModules?.RNGoogleMobileAdsModule) {
      cachedSdk = null;
      return null;
    }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cachedSdk = require('react-native-google-mobile-ads') as SdkModule;
    return cachedSdk;
  } catch {
    cachedSdk = null;
    return null;
  }
}

class AdManagerImpl {
  private initialized = false;
  private initializingPromise: Promise<boolean> | null = null;

  private rewardedState: AdLifecycleState = 'idle';
  private interstitialState: AdLifecycleState = 'idle';
  private rewardedInstance: any = null;
  private interstitialInstance: any = null;

  private isFullscreenShowing = false;
  private lastRewardedClosedAt = 0;
  private interstitialsShownThisSession = 0;
  private lastInterstitialLevel = 0;

  private stateListeners = new Set<() => void>();

  private notifyListeners() {
    this.stateListeners.forEach((fn) => fn());
  }

  subscribe(fn: () => void): () => void {
    this.stateListeners.add(fn);
    return () => this.stateListeners.delete(fn);
  }

  getRewardedState(): AdLifecycleState {
    return this.rewardedState;
  }

  getInterstitialState(): AdLifecycleState {
    return this.interstitialState;
  }

  isAdShowing(): boolean {
    return this.isFullscreenShowing;
  }

  isSdkAvailable(): boolean {
    return getGoogleMobileAdsSdk() !== null;
  }

  async initializeAds(): Promise<boolean> {
    if (this.initialized) return true;
    if (this.initializingPromise) return this.initializingPromise;

    this.initializingPromise = (async () => {
      await rewardManager.init();
      const sdk = getGoogleMobileAdsSdk();
      if (!sdk) {
        this.rewardedState = 'unavailable';
        this.interstitialState = 'unavailable';
        logAdEvent('SDK_UNAVAILABLE', 'sdk', 'Native Google Mobile Ads module unavailable (Expo Go or web)');
        this.notifyListeners();
        return false;
      }

      try {
        // 1. Request Google UMP Consent before initializing Mobile Ads SDK
        try {
          const consentInfo = await sdk.AdsConsent.requestInfoUpdate();
          if (consentInfo.isConsentFormAvailable) {
            await sdk.AdsConsent.loadAndShowConsentFormIfRequired();
          }
          logAdEvent('CONSENT_UPDATED', 'sdk', `Consent status: ${consentInfo.status}`);
        } catch (consentErr: any) {
          logAdEvent('CONSENT_ERROR', 'sdk', consentErr?.message ?? 'Consent check skipped');
        }

        // 2. Initialize Mobile Ads SDK once
        await sdk.default().initialize();
        this.initialized = true;
        logAdEvent('SDK_INIT_SUCCESS', 'sdk', `Initialized (testMode=${AdConfig.isTestMode})`);
        this.preloadAds();
        return true;
      } catch (err: any) {
        logAdEvent('SDK_INIT_FAILURE', 'sdk', err?.message ?? 'SDK initialization failed');
        this.rewardedState = 'failed';
        this.interstitialState = 'failed';
        this.notifyListeners();
        return false;
      } finally {
        this.initializingPromise = null;
      }
    })();

    return this.initializingPromise;
  }

  preloadAds(): void {
    void this.loadRewardedAd();
    void this.loadInterstitialAd();
  }

  loadRewardedAd(): Promise<boolean> {
    const sdk = getGoogleMobileAdsSdk();
    if (!sdk) {
      this.rewardedState = 'unavailable';
      this.notifyListeners();
      return Promise.resolve(false);
    }
    if (this.rewardedState === 'loaded' && this.rewardedInstance) {
      return Promise.resolve(true);
    }
    if (this.rewardedState === 'loading') {
      return new Promise((resolve) => {
        const check = setInterval(() => {
          if (this.rewardedState !== 'loading') {
            clearInterval(check);
            resolve(this.rewardedState === 'loaded');
          }
        }, 150);
        setTimeout(() => {
          clearInterval(check);
          resolve(this.rewardedState === 'loaded');
        }, AdConfig.timeouts.loadTimeoutMs);
      });
    }

    this.rewardedState = 'loading';
    this.notifyListeners();
    logAdEvent('AD_REQUEST', 'rewarded', `Loading rewarded ad`);

    return new Promise((resolve) => {
      const ad = sdk.RewardedAd.createForAdRequest(AdConfig.rewardedUnitId);
      let settled = false;

      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        unsubLoaded();
        unsubError();
        clearTimeout(timer);
        resolve(ok);
      };

      const timer = setTimeout(() => {
        this.rewardedState = 'failed';
        this.rewardedInstance = null;
        logAdEvent('AD_LOAD_FAILURE', 'rewarded', 'Load timed out');
        this.notifyListeners();
        finish(false);
      }, AdConfig.timeouts.loadTimeoutMs);

      const unsubLoaded = ad.addAdEventListener(sdk.RewardedAdEventType.LOADED, () => {
        this.rewardedInstance = ad;
        this.rewardedState = 'loaded';
        logAdEvent('AD_LOADED', 'rewarded', 'Rewarded ad ready');
        this.notifyListeners();
        finish(true);
      });

      const unsubError = ad.addAdEventListener(sdk.AdEventType.ERROR, (err: any) => {
        this.rewardedInstance = null;
        this.rewardedState = 'failed';
        logAdEvent('AD_LOAD_FAILURE', 'rewarded', err?.message ?? 'Failed to load');
        this.notifyListeners();
        finish(false);
      });

      ad.load();
    });
  }

  async showRewardedAd(
    rewardType: RewardType,
    context: AdContextInfo,
    onGranted: (tx: import('./AdTypes').RewardTransaction) => void
  ): Promise<RewardedShowOutcome> {
    if (this.isFullscreenShowing) {
      return { status: 'busy', message: 'An ad is already open.' };
    }

    const sdk = getGoogleMobileAdsSdk();
    if (!sdk) {
      return { status: 'unavailable', message: 'No ad is available right now. Please try again later.' };
    }

    if (!this.initialized) {
      const ok = await this.initializeAds();
      if (!ok) {
        return { status: 'unavailable', message: 'No ad is available right now. Please try again later.' };
      }
    }

    if (this.rewardedState !== 'loaded' || !this.rewardedInstance) {
      const loaded = await this.loadRewardedAd();
      if (!loaded || !this.rewardedInstance) {
        return { status: 'unavailable', message: 'No ad is available right now. Please try again later.' };
      }
    }

    const ad = this.rewardedInstance;
    this.rewardedInstance = null;
    this.isFullscreenShowing = true;
    this.rewardedState = 'showing';
    this.notifyListeners();

    const tx = rewardManager.createPendingTransaction(
      rewardType,
      AdConfig.rewardedUnitId,
      context.levelSessionId
    );

    return new Promise((resolve) => {
      let earnedTx: import('./AdTypes').RewardTransaction | null = null;
      let resolved = false;

      const cleanup = () => {
        unsubOpened();
        unsubEarned();
        unsubClosed();
        unsubError();
        this.isFullscreenShowing = false;
        this.lastRewardedClosedAt = Date.now();
        this.rewardedState = 'idle';
        this.notifyListeners();
        void this.loadRewardedAd();
      };

      const unsubOpened = ad.addAdEventListener(sdk.AdEventType.OPENED, () => {
        logAdEvent('AD_OPENED', 'rewarded', `Opened for ${rewardType} on ${context.screen}`);
      });

      const unsubEarned = ad.addAdEventListener(sdk.RewardedAdEventType.EARNED_REWARD, () => {
        // Strict exactly-once confirmation for this attempt's transactionId
        const confirmed = rewardManager.markEarned(tx.transactionId);
        if (confirmed) {
          const granted = rewardManager.markGranted(confirmed.transactionId);
          if (granted) {
            earnedTx = granted;
            onGranted(granted);
          }
        }
      });

      const unsubClosed = ad.addAdEventListener(sdk.AdEventType.CLOSED, () => {
        logAdEvent('AD_DISMISSED', 'rewarded', `Closed (${tx.transactionId})`);
        cleanup();
        if (resolved) return;
        resolved = true;
        if (earnedTx) {
          resolve({ status: 'granted', transaction: earnedTx });
        } else {
          const failed = rewardManager.markFailed(tx.transactionId, 'Closed without earning reward') ?? tx;
          resolve({
            status: 'closed_without_reward',
            message: "You didn't complete the ad. No reward was added.",
            transaction: failed,
          });
        }
      });

      const unsubError = ad.addAdEventListener(sdk.AdEventType.ERROR, (err: any) => {
        const msg = err?.message ?? 'Ad presentation failed';
        logAdEvent('AD_SHOW_FAILURE', 'rewarded', msg);
        cleanup();
        if (resolved) return;
        resolved = true;
        const failed = rewardManager.markFailed(tx.transactionId, msg) ?? tx;
        resolve({
          status: 'failed',
          message: 'No ad is available right now. Please try again later.',
          transaction: failed,
        });
      });

      try {
        ad.show();
      } catch (err: any) {
        const msg = err?.message ?? 'Failed to present rewarded ad';
        logAdEvent('AD_SHOW_FAILURE', 'rewarded', msg);
        cleanup();
        if (!resolved) {
          resolved = true;
          const failed = rewardManager.markFailed(tx.transactionId, msg) ?? tx;
          resolve({ status: 'failed', message: 'No ad is available right now. Please try again later.', transaction: failed });
        }
      }
    });
  }

  loadInterstitialAd(): Promise<boolean> {
    const sdk = getGoogleMobileAdsSdk();
    if (!sdk) {
      this.interstitialState = 'unavailable';
      this.notifyListeners();
      return Promise.resolve(false);
    }
    if (this.interstitialState === 'loaded' && this.interstitialInstance) {
      return Promise.resolve(true);
    }
    if (this.interstitialState === 'loading') {
      return Promise.resolve(false);
    }

    this.interstitialState = 'loading';
    this.notifyListeners();
    logAdEvent('AD_REQUEST', 'interstitial', 'Loading interstitial ad');

    return new Promise((resolve) => {
      const ad = sdk.InterstitialAd.createForAdRequest(AdConfig.interstitialUnitId);
      let settled = false;

      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        unsubLoaded();
        unsubError();
        clearTimeout(timer);
        resolve(ok);
      };

      const timer = setTimeout(() => {
        this.interstitialState = 'failed';
        this.interstitialInstance = null;
        logAdEvent('AD_LOAD_FAILURE', 'interstitial', 'Load timed out');
        this.notifyListeners();
        finish(false);
      }, AdConfig.timeouts.loadTimeoutMs);

      const unsubLoaded = ad.addAdEventListener(sdk.AdEventType.LOADED, () => {
        this.interstitialInstance = ad;
        this.interstitialState = 'loaded';
        logAdEvent('AD_LOADED', 'interstitial', 'Interstitial ad ready');
        this.notifyListeners();
        finish(true);
      });

      const unsubError = ad.addAdEventListener(sdk.AdEventType.ERROR, (err: any) => {
        this.interstitialInstance = null;
        this.interstitialState = 'failed';
        logAdEvent('AD_LOAD_FAILURE', 'interstitial', err?.message ?? 'Failed to load');
        this.notifyListeners();
        finish(false);
      });

      ad.load();
    });
  }

  canShowInterstitial(completedCount: number): boolean {
    if (this.isFullscreenShowing) return false;
    if (completedCount <= AdConfig.interstitialPolicy.minCompletedBeforeFirst) return false;
    if (this.interstitialsShownThisSession >= AdConfig.interstitialPolicy.maxPerSession) return false;
    if (Date.now() - this.lastRewardedClosedAt < AdConfig.interstitialPolicy.cooldownAfterRewardedMs) return false;
    if (completedCount - this.lastInterstitialLevel < AdConfig.interstitialPolicy.everyNLevels) return false;
    return this.interstitialState === 'loaded' && this.interstitialInstance !== null;
  }

  async showInterstitialAd(context: AdContextInfo, completedCount: number): Promise<boolean> {
    const sdk = getGoogleMobileAdsSdk();
    if (!sdk || !this.canShowInterstitial(completedCount)) {
      return false;
    }

    const ad = this.interstitialInstance;
    this.interstitialInstance = null;
    this.isFullscreenShowing = true;
    this.interstitialState = 'showing';
    this.notifyListeners();

    return new Promise((resolve) => {
      let resolved = false;
      const cleanup = () => {
        unsubOpened();
        unsubClosed();
        unsubError();
        this.isFullscreenShowing = false;
        this.interstitialState = 'idle';
        this.notifyListeners();
        void this.loadInterstitialAd();
      };

      const unsubOpened = ad.addAdEventListener(sdk.AdEventType.OPENED, () => {
        this.interstitialsShownThisSession += 1;
        this.lastInterstitialLevel = completedCount;
        logAdEvent('AD_OPENED', 'interstitial', `Opened on ${context.screen}`);
      });

      const unsubClosed = ad.addAdEventListener(sdk.AdEventType.CLOSED, () => {
        logAdEvent('AD_DISMISSED', 'interstitial', 'Interstitial dismissed');
        cleanup();
        if (!resolved) {
          resolved = true;
          resolve(true);
        }
      });

      const unsubError = ad.addAdEventListener(sdk.AdEventType.ERROR, (err: any) => {
        logAdEvent('AD_SHOW_FAILURE', 'interstitial', err?.message ?? 'Interstitial show failed');
        cleanup();
        if (!resolved) {
          resolved = true;
          resolve(false);
        }
      });

      try {
        ad.show();
      } catch (err: any) {
        logAdEvent('AD_SHOW_FAILURE', 'interstitial', err?.message ?? 'Interstitial show threw');
        cleanup();
        if (!resolved) {
          resolved = true;
          resolve(false);
        }
      }
    });
  }

  disposeAds(): void {
    this.rewardedInstance = null;
    this.interstitialInstance = null;
    this.rewardedState = 'idle';
    this.interstitialState = 'idle';
    this.isFullscreenShowing = false;
    this.notifyListeners();
  }
}

export const adManager = new AdManagerImpl();
