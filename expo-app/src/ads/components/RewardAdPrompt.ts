import { Alert } from 'react-native';
import { RewardTransaction, RewardType } from '../AdTypes';

const CONFIRM_MESSAGES: Record<RewardType, { title: string; message: string }> = {
  HINT: { title: 'Free Hint', message: 'Watch an ad to receive 1 free hint?' },
  EXTRA_TIME: { title: 'Extra Time', message: 'Watch an ad to get 10 extra seconds?' },
  STREAK_RESTORE: { title: 'Restore Streak', message: 'Watch an ad to restore your streak?' },
  BONUS_POINTS: { title: 'Bonus Points', message: 'Watch an ad to earn 5 points?' },
  UNDO: { title: 'Free Undo', message: 'Watch an ad to receive 1 undo move?' },
  MISTAKE_RECOVERY: { title: 'Mistake Recovery', message: 'Watch an ad to recover 1 mistake?' },
};

export function confirmAndRunRewardedAd(params: {
  rewardType: RewardType;
  runAd: (onGranted: (tx: RewardTransaction) => void) => Promise<{ status: string; message?: string }>;
  onGranted: (tx: RewardTransaction) => void;
  onStatusMessage: (msg: string) => void;
}) {
  const { rewardType, runAd, onGranted, onStatusMessage } = params;
  const copy = CONFIRM_MESSAGES[rewardType];

  Alert.alert(copy.title, copy.message, [
    { text: 'Cancel', style: 'cancel' },
    {
      text: 'Watch Ad',
      onPress: async () => {
        const outcome = await runAd(onGranted);
        if (outcome.status === 'granted') {
          onStatusMessage('Reward received!');
        } else if (outcome.status === 'closed_without_reward') {
          onStatusMessage("You didn't complete the ad. No reward was added.");
        } else if (outcome.status === 'unavailable' || outcome.status === 'failed') {
          onStatusMessage('No ad is available right now. Please try again later.');
        }
      },
    },
  ]);
}
