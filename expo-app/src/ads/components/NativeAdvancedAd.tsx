import React, { useEffect, useMemo, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { AdConfig } from '../AdConfig';
import { logAdEvent } from '../AdCallbacks';
import { getGoogleMobileAdsSdk } from '../AdManager';
import { useApp } from '../../data/AppContext';
import { ACCENT_COLORS } from '../../theme/themes';

export const NativeAdvancedAdCard: React.FC<{ screen: string }> = ({ screen }) => {
  const sdk = useMemo(() => getGoogleMobileAdsSdk(), []);
  const { palette } = useApp();
  const [nativeAd, setNativeAd] = useState<any>(null);

  useEffect(() => {
    if (!sdk) return;
    let mounted = true;
    let loadedAd: any = null;

    logAdEvent('AD_REQUEST', 'native', `Requesting native ad on ${screen}`);
    sdk.NativeAd.createForAdRequest(AdConfig.nativeUnitId)
      .then((ad) => {
        if (!mounted) {
          ad.destroy();
          return;
        }
        loadedAd = ad;
        setNativeAd(ad);
        logAdEvent('AD_LOADED', 'native', `Native ad loaded on ${screen}`);
      })
      .catch((err) => {
        logAdEvent('AD_LOAD_FAILURE', 'native', `Native ad failed on ${screen}: ${err?.message ?? 'no fill'}`);
      });

    return () => {
      mounted = false;
      if (loadedAd) {
        loadedAd.destroy();
      }
    };
  }, [sdk, screen]);

  if (!sdk) {
    if (!__DEV__) return null;
    return (
      <View style={[styles.card, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}>
        <View style={styles.header}>
          <View style={styles.adBadge}>
            <Text style={styles.adBadgeText}>Ad · Sponsored</Text>
          </View>
        </View>
        <Text style={[styles.headline, { color: palette.onSurface }]}>Native Ad Placement ({screen})</Text>
        <Text style={[styles.body, { color: palette.onSurfaceVariant }]}>
          Live AdMob Native ads render in a Development / EAS Build (Expo Go does not include native AdMob).
        </Text>
      </View>
    );
  }

  if (!nativeAd) {
    return null;
  }

  const { NativeAdView, NativeAsset, NativeAssetType } = sdk;

  return (
    <NativeAdView
      nativeAd={nativeAd}
      style={[styles.card, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}
    >
      <View style={styles.header}>
        <View style={styles.adBadge}>
          <Text style={styles.adBadgeText}>Ad · Sponsored</Text>
        </View>
      </View>

      <View style={styles.bodyRow}>
        {nativeAd.icon?.url && (
          <NativeAsset assetType={NativeAssetType.ICON}>
            <Image source={{ uri: nativeAd.icon.url }} style={styles.icon} />
          </NativeAsset>
        )}
        <View style={{ flex: 1, gap: 3 }}>
          <NativeAsset assetType={NativeAssetType.HEADLINE}>
            <Text style={[styles.headline, { color: palette.onSurface }]} numberOfLines={1}>
              {nativeAd.headline}
            </Text>
          </NativeAsset>
          {!!nativeAd.body && (
            <NativeAsset assetType={NativeAssetType.BODY}>
              <Text style={[styles.body, { color: palette.onSurfaceVariant }]} numberOfLines={2}>
                {nativeAd.body}
              </Text>
            </NativeAsset>
          )}
        </View>
        {!!nativeAd.callToAction && (
          <NativeAsset assetType={NativeAssetType.CALL_TO_ACTION}>
            <Text style={styles.cta}>{nativeAd.callToAction}</Text>
          </NativeAsset>
        )}
      </View>
    </NativeAdView>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  adBadge: {
    backgroundColor: `${ACCENT_COLORS.warning}26`,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  adBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: ACCENT_COLORS.warning,
  },
  bodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  icon: {
    width: 42,
    height: 42,
    borderRadius: 10,
  },
  headline: {
    fontSize: 14,
    fontWeight: '700',
  },
  body: {
    fontSize: 12,
  },
  cta: {
    backgroundColor: ACCENT_COLORS.secondary,
    color: ACCENT_COLORS.onSecondary,
    fontSize: 12,
    fontWeight: '800',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    overflow: 'hidden',
  },
});
