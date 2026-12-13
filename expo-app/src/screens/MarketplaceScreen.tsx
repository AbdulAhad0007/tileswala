import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../data/AppContext';
import { MARKET_CATEGORIES, MARKET_ITEMS, MarketCategory, MarketItem } from '../data/marketplaceCatalog';
import { ACCENT_COLORS } from '../theme/themes';
import { BottomDock, CoinPill, DockTabKey, ScreenContainer, TopBar } from '../components/CommonUI';
import { BannerAdSlot } from '../ads/components/BannerAd';
import { NativeAdvancedAdCard } from '../ads/components/NativeAdvancedAd';
import { useRewardedAd } from '../ads/hooks/useRewardedAd';
import { confirmAndRunRewardedAd } from '../ads/components/RewardAdPrompt';

const SHORT_CAT_LABELS: Record<'all' | MarketCategory, string> = {
  all: 'All',
  powerups: 'Power-Ups',
  visuals: 'Visuals',
  profile: 'Profile',
  legendary: 'Legendary',
};

const CAT_ICONS: Record<MarketCategory, keyof typeof Ionicons.glyphMap> = {
  powerups: 'flash',
  visuals: 'color-palette',
  profile: 'person-circle',
  legendary: 'diamond',
};

export const MarketplaceScreen: React.FC<{
  onNavigateTab: (tab: DockTabKey) => void;
}> = ({ onNavigateTab }) => {
  const { state, palette, buyOrToggleMarketItem, grantAdReward, showToast } = useApp();
  const { requestRewardedAd, isRequesting } = useRewardedAd();
  const [selectedCat, setSelectedCat] = useState<'all' | MarketCategory>('all');
  const [pendingItem, setPendingItem] = useState<MarketItem | null>(null);
  const [quantity, setQuantity] = useState(1);

  const categoriesToShow =
    selectedCat === 'all' ? MARKET_CATEGORIES : MARKET_CATEGORIES.filter((c) => c.id === selectedCat);

  const handleItemPress = (item: MarketItem) => {
    const owned = (state.ownedMarketItems ?? []).includes(item.id);
    if (!item.consumable && owned) {
      buyOrToggleMarketItem(item, 1);
      return;
    }
    setQuantity(1);
    setPendingItem(item);
  };

  const totalPrice = pendingItem ? pendingItem.price * (pendingItem.consumable ? quantity : 1) : 0;
  const canAffordModal = state.coins >= totalPrice;

  return (
    <View style={{ flex: 1, backgroundColor: palette.surface }}>
      <ScreenContainer>
        <TopBar
          title="Marketplace"
          subtitle="Spend points on boosts & cosmetics"
          trailing={<CoinPill coins={state.coins} />}
        />

        {/* Clear, fully-visible wrapped Category Pills */}
        <View style={styles.catGrid}>
          {(['all', 'powerups', 'visuals', 'profile', 'legendary'] as const).map((catKey) => {
            const active = selectedCat === catKey;
            return (
              <TouchableOpacity
                key={catKey}
                onPress={() => setSelectedCat(catKey)}
                style={[
                  styles.catChip,
                  {
                    backgroundColor: active ? ACCENT_COLORS.primary : palette.surfaceContainer,
                    borderColor: active ? ACCENT_COLORS.primary : palette.outlineVariant,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: active ? ACCENT_COLORS.onPrimary : palette.onSurface,
                  }}
                >
                  {SHORT_CAT_LABELS[catKey]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 18, paddingBottom: 24 }}>
          <TouchableOpacity
            disabled={isRequesting}
            onPress={() =>
              confirmAndRunRewardedAd({
                rewardType: 'BONUS_POINTS',
                runAd: (onGranted) => requestRewardedAd('BONUS_POINTS', { screen: 'marketplace' }, onGranted),
                onGranted: (tx) => grantAdReward(tx),
                onStatusMessage: showToast,
              })
            }
            style={[
              styles.itemCard,
              {
                backgroundColor: `${ACCENT_COLORS.primary}20`,
                borderColor: ACCENT_COLORS.primary,
                opacity: isRequesting ? 0.5 : 1,
              },
            ]}
          >
            <View style={[styles.iconBox, { backgroundColor: `${ACCENT_COLORS.primary}30` }]}>
              <Ionicons name="play-circle" size={22} color={ACCENT_COLORS.primary} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontSize: 15, fontWeight: '800', color: palette.onSurface }}>Free +5 Points</Text>
              <Text style={{ fontSize: 12, color: palette.onSurfaceVariant }}>Watch a short rewarded ad</Text>
            </View>
            <View style={[styles.buyBtn, { backgroundColor: ACCENT_COLORS.primary }]}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: ACCENT_COLORS.onPrimary }}>Watch Ad</Text>
            </View>
          </TouchableOpacity>

          <NativeAdvancedAdCard screen="marketplace" />

          {categoriesToShow.map((cat) => {
            const items = MARKET_ITEMS.filter((i) => i.category === cat.id);
            return (
              <View key={cat.id} style={{ gap: 10 }}>
                <View style={styles.catHeader}>
                  <Ionicons name={CAT_ICONS[cat.id]} size={16} color={ACCENT_COLORS.secondary} />
                  <View>
                    <Text style={{ fontSize: 15, fontWeight: '800', color: ACCENT_COLORS.secondary }}>{cat.title}</Text>
                    <Text style={{ fontSize: 11, color: palette.onSurfaceVariant }}>{cat.subtitle}</Text>
                  </View>
                </View>

                {items.map((item) => {
                  const owned = (state.ownedMarketItems ?? []).includes(item.id);
                  const equipped = (state.equippedMarketItems ?? []).includes(item.id);
                  const qty = state.marketInventory?.[item.id] ?? 0;
                  const canAfford = state.coins >= item.price;

                  const btnLabel = item.consumable
                    ? `${item.price.toLocaleString()} pts`
                    : equipped
                    ? 'Equipped'
                    : owned
                    ? 'Equip'
                    : `${item.price.toLocaleString()} pts`;

                  const btnBg = equipped
                    ? ACCENT_COLORS.success
                    : owned
                    ? ACCENT_COLORS.secondary
                    : canAfford
                    ? ACCENT_COLORS.primary
                    : palette.surfaceContainerHigh;

                  const btnTextColor =
                    equipped || owned || canAfford ? ACCENT_COLORS.onPrimary : palette.onSurfaceVariant;

                  return (
                    <TouchableOpacity
                      key={item.id}
                      activeOpacity={0.85}
                      onPress={() => handleItemPress(item)}
                      style={[
                        styles.itemCard,
                        {
                          backgroundColor: palette.surfaceContainer,
                          borderColor: equipped ? ACCENT_COLORS.success : palette.outlineVariant,
                        },
                      ]}
                    >
                      <View style={[styles.iconBox, { backgroundColor: palette.surfaceContainerHigh }]}>
                        <Ionicons name={CAT_ICONS[item.category]} size={18} color={ACCENT_COLORS.primary} />
                      </View>
                      <View style={{ flex: 1, gap: 3 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <Text style={{ fontSize: 15, fontWeight: '700', color: palette.onSurface }}>{item.name}</Text>
                          {item.consumable && qty > 0 && (
                            <View style={styles.qtyBadge}>
                              <Text style={{ fontSize: 10, fontWeight: '800', color: ACCENT_COLORS.onSecondary }}>
                                ×{qty}
                              </Text>
                            </View>
                          )}
                        </View>
                        <Text style={{ fontSize: 12, color: palette.onSurfaceVariant }}>{item.description}</Text>
                      </View>
                      <View style={[styles.buyBtn, { backgroundColor: btnBg }]}>
                        <Text style={{ fontSize: 12, fontWeight: '800', color: btnTextColor }}>{btnLabel}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            );
          })}
        </ScrollView>
      </ScreenContainer>

      {/* Themed Purchase Confirmation Modal with +/- Quantity */}
      <Modal visible={pendingItem !== null} transparent animationType="fade" onRequestClose={() => setPendingItem(null)}>
        <View style={styles.modalBackdrop}>
          {pendingItem && (
            <View
              style={[
                styles.modalCard,
                { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant },
              ]}
            >
              <View style={styles.modalHeader}>
                <View style={[styles.iconBox, { backgroundColor: `${ACCENT_COLORS.primary}25` }]}>
                  <Ionicons name={CAT_ICONS[pendingItem.category]} size={22} color={ACCENT_COLORS.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: ACCENT_COLORS.secondary }}>
                    CONFIRM PURCHASE
                  </Text>
                  <Text style={{ fontSize: 18, fontWeight: '800', color: palette.onSurface }}>
                    {pendingItem.name}
                  </Text>
                </View>
              </View>

              <Text style={{ fontSize: 13, color: palette.onSurfaceVariant }}>{pendingItem.description}</Text>

              {pendingItem.consumable && (
                <View
                  style={[
                    styles.stepperRow,
                    { backgroundColor: palette.surfaceContainerLow, borderColor: palette.outlineVariant },
                  ]}
                >
                  <Text style={{ fontSize: 14, fontWeight: '600', color: palette.onSurface }}>Quantity</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <TouchableOpacity
                      onPress={() => setQuantity((q) => Math.max(1, q - 1))}
                      style={[
                        styles.stepBtn,
                        { backgroundColor: palette.surfaceContainerHigh, borderColor: palette.outlineVariant },
                      ]}
                    >
                      <Ionicons name="remove" size={18} color={palette.onSurface} />
                    </TouchableOpacity>
                    <Text style={[styles.mono, { fontSize: 18, color: palette.onSurface, minWidth: 28, textAlign: 'center' }]}>
                      {quantity}
                    </Text>
                    <TouchableOpacity
                      onPress={() => setQuantity((q) => Math.min(99, q + 1))}
                      style={[
                        styles.stepBtn,
                        { backgroundColor: ACCENT_COLORS.primary, borderColor: ACCENT_COLORS.primary },
                      ]}
                    >
                      <Ionicons name="add" size={18} color={ACCENT_COLORS.onPrimary} />
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              <View style={[styles.summaryBox, { backgroundColor: palette.surfaceContainerLow }]}>
                <View style={styles.summaryRow}>
                  <Text style={{ fontSize: 13, color: palette.onSurfaceVariant }}>Total Cost</Text>
                  <Text style={[styles.mono, { fontSize: 15, color: ACCENT_COLORS.warning }]}>
                    {totalPrice.toLocaleString()} pts
                  </Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={{ fontSize: 13, color: palette.onSurfaceVariant }}>Your Balance</Text>
                  <Text
                    style={[
                      styles.mono,
                      { fontSize: 14, color: canAffordModal ? ACCENT_COLORS.success : ACCENT_COLORS.error },
                    ]}
                  >
                    {state.coins.toLocaleString()} pts
                  </Text>
                </View>
              </View>

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity
                  onPress={() => setPendingItem(null)}
                  style={[styles.modalBtn, { backgroundColor: palette.surfaceContainerHigh, borderColor: palette.outlineVariant, borderWidth: 1 }]}
                >
                  <Text style={{ fontWeight: '700', color: palette.onSurface }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  disabled={!canAffordModal}
                  onPress={() => {
                    const item = pendingItem;
                    const q = item.consumable ? quantity : 1;
                    setPendingItem(null);
                    buyOrToggleMarketItem(item, q);
                  }}
                  style={[
                    styles.modalBtn,
                    {
                      backgroundColor: canAffordModal ? ACCENT_COLORS.primary : palette.surfaceContainerHigh,
                      opacity: canAffordModal ? 1 : 0.55,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontWeight: '800',
                      color: canAffordModal ? ACCENT_COLORS.onPrimary : palette.onSurfaceVariant,
                    }}
                  >
                    {canAffordModal ? 'Confirm' : 'Not Enough Pts'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </Modal>

      <BannerAdSlot screen="marketplace" />
      <BottomDock current="marketplace" onNavigate={onNavigateTab} />
    </View>
  );
};

const styles = StyleSheet.create({
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  catHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  qtyBadge: {
    backgroundColor: ACCENT_COLORS.secondary,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  buyBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    minWidth: 84,
    alignItems: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 12, 18, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 24,
    borderWidth: 1.5,
    padding: 20,
    gap: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepperRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryBox: {
    borderRadius: 14,
    padding: 12,
    gap: 6,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mono: {
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  modalBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
