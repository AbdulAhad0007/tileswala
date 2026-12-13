import AsyncStorage from '@react-native-async-storage/async-storage';
import { AdConfig } from './AdConfig';
import { logAdEvent } from './AdCallbacks';
import { RewardTransaction, RewardType } from './AdTypes';

const LEDGER_STORAGE_KEY = 'tileswala_reward_tx_ledger_v1';
const MAX_LEDGER_ITEMS = 100;

export class RewardManager {
  private ledger: RewardTransaction[] = [];
  private loaded = false;
  private grantedIds = new Set<string>();
  private earnedIds = new Set<string>();

  async init(): Promise<void> {
    if (this.loaded) return;
    try {
      const raw = await AsyncStorage.getItem(LEDGER_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as RewardTransaction[];
        // Any pending transactions left from an interrupted app session must be marked expired, never invented.
        const now = Date.now();
        this.ledger = parsed.map((tx) => {
          if (tx.status === 'pending') {
            return { ...tx, status: 'expired', failureReason: 'App interrupted before confirmation' };
          }
          if (tx.status === 'earned') this.earnedIds.add(tx.transactionId);
          if (tx.status === 'granted') {
            this.earnedIds.add(tx.transactionId);
            this.grantedIds.add(tx.transactionId);
          }
          return tx;
        });
        await this.persist();
      }
    } catch {
      this.ledger = [];
    } finally {
      this.loaded = true;
    }
  }

  private async persist(): Promise<void> {
    try {
      await AsyncStorage.setItem(LEDGER_STORAGE_KEY, JSON.stringify(this.ledger.slice(0, MAX_LEDGER_ITEMS)));
    } catch {
      // Ignore storage write errors safely
    }
  }

  createPendingTransaction(
    rewardType: RewardType,
    adUnitId: string,
    levelSessionId?: string
  ): RewardTransaction {
    const id = `tx_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    const tx: RewardTransaction = {
      transactionId: id,
      rewardType,
      rewardQuantity: AdConfig.rewardAmounts[rewardType],
      adFormat: 'rewarded',
      adUnitId,
      createdAt: Date.now(),
      status: 'pending',
      levelSessionId,
    };
    this.ledger = [tx, ...this.ledger].slice(0, MAX_LEDGER_ITEMS);
    void this.persist();
    return tx;
  }

  /**
   * Marks a pending transaction as earned ONLY once when the official EARNED_REWARD callback fires.
   * Returns null if this is a duplicate, unknown, or non-pending transaction.
   */
  markEarned(transactionId: string): RewardTransaction | null {
    if (this.earnedIds.has(transactionId) || this.grantedIds.has(transactionId)) {
      logAdEvent('DUPLICATE_REWARD_PREVENTED', 'rewarded', `Duplicate EARNED_REWARD ignored for ${transactionId}`);
      return null;
    }
    const idx = this.ledger.findIndex((t) => t.transactionId === transactionId);
    if (idx === -1) {
      logAdEvent('REWARD_REJECTED', 'rewarded', `Unknown transaction ${transactionId}`);
      return null;
    }
    const current = this.ledger[idx];
    if (current.status !== 'pending') {
      logAdEvent('REWARD_REJECTED', 'rewarded', `Transaction ${transactionId} is in state ${current.status}`);
      return null;
    }

    const updated: RewardTransaction = {
      ...current,
      status: 'earned',
      confirmedAt: Date.now(),
    };
    this.earnedIds.add(transactionId);
    this.ledger[idx] = updated;
    logAdEvent('REWARD_EARNED', 'rewarded', `${updated.rewardType} x${updated.rewardQuantity} (${transactionId})`);
    void this.persist();
    return updated;
  }

  /**
   * Transitions an earned transaction to granted exactly once.
   */
  markGranted(transactionId: string): RewardTransaction | null {
    if (this.grantedIds.has(transactionId)) {
      logAdEvent('DUPLICATE_REWARD_PREVENTED', 'rewarded', `Duplicate grant prevented for ${transactionId}`);
      return null;
    }
    const idx = this.ledger.findIndex((t) => t.transactionId === transactionId);
    if (idx === -1) return null;
    const current = this.ledger[idx];
    if (current.status !== 'earned') {
      logAdEvent('REWARD_REJECTED', 'rewarded', `Cannot grant ${transactionId} from state ${current.status}`);
      return null;
    }

    const updated: RewardTransaction = { ...current, status: 'granted' };
    this.grantedIds.add(transactionId);
    this.ledger[idx] = updated;
    logAdEvent('REWARD_GRANTED', 'rewarded', `Granted ${updated.rewardType} x${updated.rewardQuantity} (${transactionId})`);
    void this.persist();
    return updated;
  }

  markFailed(transactionId: string, reason: string): RewardTransaction | null {
    const idx = this.ledger.findIndex((t) => t.transactionId === transactionId);
    if (idx === -1) return null;
    const current = this.ledger[idx];
    if (current.status !== 'pending') return current;

    const updated: RewardTransaction = {
      ...current,
      status: 'failed',
      failureReason: reason,
    };
    this.ledger[idx] = updated;
    logAdEvent('REWARD_REJECTED', 'rewarded', `Failed ${transactionId}: ${reason}`);
    void this.persist();
    return updated;
  }

  getLedger(): readonly RewardTransaction[] {
    return this.ledger;
  }
}

export const rewardManager = new RewardManager();
