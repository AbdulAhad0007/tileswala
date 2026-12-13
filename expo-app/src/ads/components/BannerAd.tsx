import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AdConfig } from '../AdConfig';
import { logAdEvent } from '../AdCallbacks';
import { getGoogleMobileAdsSdk } from '../AdManager';
import { useApp } from '../../data/AppContext';
import { ACCENT_COLORS } from '../../theme/themes';

interface Props {
  screen: string;
  respectBottomInset?: boolean;
}

export const BannerAdSlot: React.FC<Props> = ({ screen, respectBottomInset = false }) => {
  const sdk = useMemo(() => getGoogleMobileAdsSdk(), []);
  const { palette } = useApp();
  const insets = useSafeAreaInsets();
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  if (!sdk) {
    if (!__DEV__) return null;
    // Expo Go dev-only placeholder so banner placement can be verified visually
    return (
      <View
        style={[
          styles.devPreview,
          {
            backgroundColor: palette.surfaceContainerLow,
            borderColor: palette.outlineVariant,
            marginBottom: respectBottomInset ? insets.bottom : 0,
          },
        ]}
      >
        <Text style={{ fontSize: 10, fontWeight: '800', color: ACCENT_COLORS.warning }}>AD</Text>
        <Text style={{ fontSize: 11, color: palette.onSurfaceVariant }}>
          Adaptive Banner ({screen}) · Needs Dev Build for live AdMob
        </Text>
      </View>
    );
  }

  if (failed) {
    return null;
  }

  const { BannerAd, BannerAdSize } = sdk;

  // Keep non-zero layout while loading so Android AdView measures and requests the ad properly
  return (
    <View
      style={[
        styles.container,
        {
          opacity: loaded ? 1 : 0,
          paddingBottom: respectBottomInset && loaded ? insets.bottom : 0,
        },
      ]}
    >
      <BannerAd
        unitId={AdConfig.bannerUnitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        onAdLoaded={() => {
          setLoaded(true);
          logAdEvent('AD_LOADED', 'banner', `Banner loaded on ${screen}`);
        }}
        onAdFailedToLoad={(err: any) => {
          setFailed(true);
          setLoaded(false);
          logAdEvent('AD_LOAD_FAILURE', 'banner', `Banner failed on ${screen}: ${err?.message ?? 'no fill'}`);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  devPreview: {
    width: '100%',
    height: 46,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 12,
  },
});
