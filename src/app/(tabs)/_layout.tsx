import { Tabs } from 'expo-router/js-tabs';
import { Text } from 'react-native';

const icone = (emoji: string) => () => <Text style={{ fontSize: 18 }}>{emoji}</Text>;

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: '#1F6FEB' }}>
      <Tabs.Screen name="index" options={{ title: 'Mês', tabBarIcon: icone('📅') }} />
      <Tabs.Screen name="energia" options={{ title: 'Energia', tabBarIcon: icone('⚡') }} />
      <Tabs.Screen name="imoveis" options={{ title: 'Imóveis', tabBarIcon: icone('🏠') }} />
      <Tabs.Screen name="mais" options={{ title: 'Mais', tabBarIcon: icone('⚙️') }} />
    </Tabs>
  );
}
