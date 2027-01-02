import { Tabs } from 'expo-router/js-tabs';
import { TabBar } from '../../components/TabBar';
import { useFeatures } from '../../lib/useFeatures';
import { color } from '../../theme';

// Every login starts on Home.
export const unstable_settings = { initialRouteName: 'home' };

export default function TabLayout() {
  const { bookings } = useFeatures();
  return (
    <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: color.white } }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="home" options={{ title: 'Home' }} />
      <Tabs.Protected guard={bookings}><Tabs.Screen name="book" options={{ title: 'Book' }} /></Tabs.Protected>
      <Tabs.Screen name="membership" options={{ title: 'Membership' }} />
      <Tabs.Screen name="account" options={{ title: 'Account' }} />
    </Tabs>
  );
}
