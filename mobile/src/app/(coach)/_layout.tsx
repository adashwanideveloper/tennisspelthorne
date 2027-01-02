import { Tabs } from 'expo-router/js-tabs';
import { TabBar } from '../../components/TabBar';
import { useFeatures } from '../../lib/useFeatures';
import { color } from '../../theme';

export default function CoachTabs() {
  const { bookings } = useFeatures();
  return (
    <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: color.white } }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Protected guard={bookings}><Tabs.Screen name="sessions" options={{ title: 'Sessions' }} /></Tabs.Protected>
      <Tabs.Screen name="me" options={{ title: 'Account' }} />
    </Tabs>
  );
}
