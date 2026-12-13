export type AdFormat = 'banner' | 'interstitial' | 'rewarded' | 'native';

export type AdLifecycleState = 'idle' | 'loading' | 'loaded' | 'showing' | 'failed' | 'unavailable';

export type RewardType =
  | 'HINT'
  | 'EXTRA_TIME'
  | 'STREAK_RESTORE'
  | 'BONUS_POINTS'
  | 'UNDO'
  | 'MISTAKE_RECOVERY';

export type RewardTransactionStatus = 'pending' | 'earned' | 'granted' | 'failed' | 'expired';

export interface RewardTransaction {
  transactionId: string;
  rewardType: RewardType;
  rewardQuantity: number;
  adFormat: 'rewarded';
  adUnitId: string;
  createdAt: number;
  confirmedAt?: number;
  status: RewardTransactionStatus;
  levelSessionId?: string;
  failureReason?: string;
}

export interface AdContextInfo {
  screen: string;
  levelSessionId?: string;
  gridSize?: number;
  difficulty?: string;
  levelNumber?: number;
}

export type RewardedShowOutcome =
  | { status: 'granted'; transaction: RewardTransaction }
  | { status: 'closed_without_reward'; message: string; transaction: RewardTransaction }
  | { status: 'unavailable'; message: string }
  | { status: 'failed'; message: string; transaction?: RewardTransaction }
  | { status: 'busy'; message: string };

export type AdLogEventType =
  | 'SDK_INIT_SUCCESS'
  | 'SDK_INIT_FAILURE'
  | 'SDK_UNAVAILABLE'
  | 'CONSENT_UPDATED'
  | 'CONSENT_ERROR'
  | 'AD_REQUEST'
  | 'AD_LOADED'
  | 'AD_LOAD_FAILURE'
  | 'AD_OPENED'
  | 'AD_SHOW_FAILURE'
  | 'AD_DISMISSED'
  | 'REWARD_EARNED'
  | 'REWARD_GRANTED'
  | 'REWARD_REJECTED'
  | 'DUPLICATE_REWARD_PREVENTED';

export interface AdLogEntry {
  timestamp: number;
  event: AdLogEventType;
  format: AdFormat | 'sdk';
  detail: string;
}
