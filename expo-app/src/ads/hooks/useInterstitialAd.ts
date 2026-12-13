import { useCallback, useEffect, useState } from 'react';
import { adManager } from '../AdManager';
import { AdContextInfo, AdLifecycleState } from '../AdTypes';

export function useInterstitialAd() {
  const [adState, setAdState] = useState<AdLifecycleState>(adManager.getInterstitialState());

  useEffect(() => {
    return adManager.subscribe(() => {
      setAdState(adManager.getInterstitialState());
    });
  }, []);

  const preload = useCallback(() => {
    void adManager.loadInterstitialAd();
  }, []);

  const showIfEligible = useCallback(async (context: AdContextInfo, completedCount: number): Promise<boolean> => {
    return adManager.showInterstitialAd(context, completedCount);
  }, []);

  return {
    adState,
    preload,
    showIfEligible,
  };
}
