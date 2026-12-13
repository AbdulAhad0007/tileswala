import { useCallback, useEffect, useRef, useState } from 'react';
import { adManager } from '../AdManager';
import { AdContextInfo, AdLifecycleState, RewardTransaction, RewardType, RewardedShowOutcome } from '../AdTypes';

export function useRewardedAd() {
  const [adState, setAdState] = useState<AdLifecycleState>(adManager.getRewardedState());
  const [isRequesting, setIsRequesting] = useState(false);
  const inFlightRef = useRef(false);

  useEffect(() => {
    return adManager.subscribe(() => {
      setAdState(adManager.getRewardedState());
    });
  }, []);

  const preload = useCallback(() => {
    void adManager.loadRewardedAd();
  }, []);

  const requestRewardedAd = useCallback(
    async (
      rewardType: RewardType,
      context: AdContextInfo,
      onGranted: (tx: RewardTransaction) => void
    ): Promise<RewardedShowOutcome> => {
      if (inFlightRef.current) {
        return { status: 'busy', message: 'An ad request is already in progress.' };
      }
      inFlightRef.current = true;
      setIsRequesting(true);
      try {
        return await adManager.showRewardedAd(rewardType, context, onGranted);
      } finally {
        inFlightRef.current = false;
        setIsRequesting(false);
      }
    },
    []
  );

  return {
    adState,
    isRequesting,
    isAvailable: adManager.isSdkAvailable(),
    preload,
    requestRewardedAd,
  };
}
