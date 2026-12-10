import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { migrar } from '../db/schema';

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="alugueis.db" onInit={migrar}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerBackTitle: 'Voltar' }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="energia/[competencia]" options={{ title: 'Conta de energia' }} />
        <Stack.Screen name="imovel/[id]" options={{ title: 'Imóvel' }} />
        <Stack.Screen name="contrato/[id]" options={{ title: 'Contrato' }} />
        <Stack.Screen name="cobranca/[id]" options={{ title: 'Cobrança' }} />
      </Stack>
    </SQLiteProvider>
  );
}
