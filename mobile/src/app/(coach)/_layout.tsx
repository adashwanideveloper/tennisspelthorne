import { Tabs } from 'expo-router/js-tabs';
import { TabBar } from '../../components/TabBar';
import { color } from '../../theme';

export const unstable_settings = { initialRouteName: 'sessions' };

export default function CoachTabs() {
  return (
    <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: color.white } }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="sessions" options={{ title: 'Sessions' }} />
      <Tabs.Screen name="me" options={{ title: 'Account' }} />
    </Tabs>
  );
}
