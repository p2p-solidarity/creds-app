import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MeProfileGate } from '@/components/me/MeProfileGate';
import { PageHome } from '@/components/me/PageHome';
import { useOwnPage } from '@/components/me/useOwnPage';

export default function MeTab() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ addProof?: string }>();
  const { page, addressLive } = useOwnPage();
  const addProofRequested = params.addProof === '1';
  const ready = page !== null;

  useEffect(() => {
    if (!addProofRequested || !ready) return;
    router.setParams({ addProof: '0' });
    router.push('/passport');
  }, [addProofRequested, ready]);

  if (page !== null) return <PageHome page={page} addressLive={addressLive} />;
  return (
    <View className="flex-1 bg-pageBg" style={{ paddingTop: insets.top }}>
      <MeProfileGate
        onCreatePage={() => { router.push('/me/edit'); }}
        onSetUpIdentity={() => { router.push('/onboarding?replay=1'); }}
      />
    </View>
  );
}
