import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabIcon } from '../../components/Icon';
import { color, hairline } from '../../theme';

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: color.brand,
        tabBarInactiveTintColor: color.slate,
        tabBarStyle: { backgroundColor: color.white, borderTopColor: color.line, borderTopWidth: hairline, height: 58 + insets.bottom, paddingTop: 5 },
        tabBarLabelStyle: { fontSize: 11.5, fontWeight: '500' },
        sceneStyle: { backgroundColor: color.bg },
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarIcon: (props) => <TabIcon name="home" {...props} /> }} />
      <Tabs.Screen name="membership" options={{ title: 'Membership', tabBarIcon: (props) => <TabIcon name="membership" {...props} /> }} />
      <Tabs.Screen name="account" options={{ title: 'Account', tabBarIcon: (props) => <TabIcon name="account" {...props} /> }} />
    </Tabs>
  );
}
