import test from 'node:test';
import assert from 'node:assert/strict';

// Pure state-machine verification of RewardManager & Interstitial policy rules
function createLedgerHarness() {
  const ledger = [];
  const earnedIds = new Set();
  const grantedIds = new Set();

  return {
    createPending(rewardType, quantity = 1) {
      const tx = {
        transactionId: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        rewardType,
        rewardQuantity: quantity,
        status: 'pending',
      };
      ledger.unshift(tx);
      return tx;
    },
    markEarned(txId) {
      if (earnedIds.has(txId) || grantedIds.has(txId)) return null;
      const tx = ledger.find((t) => t.transactionId === txId);
      if (!tx || tx.status !== 'pending') return null;
      tx.status = 'earned';
      earnedIds.add(txId);
      return tx;
    },
    markGranted(txId) {
      if (grantedIds.has(txId)) return null;
      const tx = ledger.find((t) => t.transactionId === txId);
      if (!tx || tx.status !== 'earned') return null;
      tx.status = 'granted';
      grantedIds.add(txId);
      return tx;
    },
    markFailed(txId) {
      const tx = ledger.find((t) => t.transactionId === txId);
      if (!tx || tx.status !== 'pending') return tx;
      tx.status = 'failed';
      return tx;
    },
  };
}

test('rewarded transaction grants exactly once and blocks duplicate callbacks', () => {
  const mgr = createLedgerHarness();
  const tx = mgr.createPending('HINT', 1);
  assert.equal(tx.status, 'pending');

  // Cannot grant before EARNED_REWARD
  assert.equal(mgr.markGranted(tx.transactionId), null);

  // First EARNED_REWARD succeeds
  const earned = mgr.markEarned(tx.transactionId);
  assert.equal(earned?.status, 'earned');

  // Duplicate EARNED_REWARD is rejected
  assert.equal(mgr.markEarned(tx.transactionId), null);

  // First grant succeeds
  const granted = mgr.markGranted(tx.transactionId);
  assert.equal(granted?.status, 'granted');

  // Duplicate grant is rejected
  assert.equal(mgr.markGranted(tx.transactionId), null);
});

test('closed-early or failed transaction cannot be granted', () => {
  const mgr = createLedgerHarness();
  const tx = mgr.createPending('EXTRA_TIME', 10);
  mgr.markFailed(tx.transactionId);
  assert.equal(tx.status, 'failed');
  assert.equal(mgr.markEarned(tx.transactionId), null);
  assert.equal(mgr.markGranted(tx.transactionId), null);
});

test('interstitial frequency policy enforces 3-level grace and 3-level interval', () => {
  const canShow = ({ completedCount, lastInterstitialLevel, shownSession, msSinceRewarded }) => {
    if (completedCount <= 3) return false;
    if (shownSession >= 6) return false;
    if (msSinceRewarded < 45_000) return false;
    if (completedCount - lastInterstitialLevel < 3) return false;
    return true;
  };

  assert.equal(canShow({ completedCount: 1, lastInterstitialLevel: 0, shownSession: 0, msSinceRewarded: 999_999 }), false);
  assert.equal(canShow({ completedCount: 3, lastInterstitialLevel: 0, shownSession: 0, msSinceRewarded: 999_999 }), false);
  assert.equal(canShow({ completedCount: 4, lastInterstitialLevel: 0, shownSession: 0, msSinceRewarded: 999_999 }), true);
  assert.equal(canShow({ completedCount: 5, lastInterstitialLevel: 4, shownSession: 1, msSinceRewarded: 999_999 }), false);
  assert.equal(canShow({ completedCount: 7, lastInterstitialLevel: 4, shownSession: 1, msSinceRewarded: 10_000 }), false);
  assert.equal(canShow({ completedCount: 7, lastInterstitialLevel: 4, shownSession: 1, msSinceRewarded: 60_000 }), true);
});
