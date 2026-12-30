import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabIcon } from '../../components/Icon';
import { color } from '../../theme';

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: color.court,
        tabBarInactiveTintColor: color.slate,
        tabBarStyle: { backgroundColor: color.white, borderTopColor: color.line, height: 60 + insets.bottom, paddingTop: 5 },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '500' },
        sceneStyle: { backgroundColor: color.bg },
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarIcon: (props) => <TabIcon name="home" {...props} /> }} />
      <Tabs.Screen name="children" options={{ title: 'Children', tabBarIcon: (props) => <TabIcon name="children" {...props} /> }} />
      <Tabs.Screen name="account" options={{ title: 'Account', tabBarIcon: (props) => <TabIcon name="account" {...props} /> }} />
    </Tabs>
  );
}
