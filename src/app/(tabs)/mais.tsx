import { useSQLiteContext } from 'expo-sqlite';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Alert, ScrollView, Text } from 'react-native';
import { Botao, Card, cores, s, Titulo } from '../../components/ui';
import { bancoVazio, exportarTudo, importarTudo } from '../../db/repo';
import { carregarDadosPlanilha } from '../../seed/planilha';

export default function MaisScreen() {
  const db = useSQLiteContext();

  const exportar = async () => {
    const backup = await exportarTudo(db);
    const arquivo = new File(Paths.cache, `alugueis-backup-${new Date().toISOString().slice(0, 10)}.json`);
    if (arquivo.exists) arquivo.delete();
    arquivo.create();
    await arquivo.write(JSON.stringify(backup, null, 2));
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(arquivo.uri, { mimeType: 'application/json', dialogTitle: 'Salvar backup' });
    } else {
      Alert.alert('Backup', `Arquivo salvo em ${arquivo.uri}`);
    }
  };

  const importar = async () => {
    const r = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
    if (r.canceled) return;
    try {
      const backup = JSON.parse(await r.result.text());
      if (backup?.app !== 'app-alugueis' || !backup.dados) throw new Error('Arquivo não é um backup deste app.');
      Alert.alert('Restaurar backup', 'Isso substitui TODOS os dados atuais. Continuar?', [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Restaurar', style: 'destructive',
          onPress: async () => {
            await importarTudo(db, backup);
            Alert.alert('Pronto', 'Backup restaurado.');
          },
        },
      ]);
    } catch (e) {
      Alert.alert('Erro', e instanceof Error ? e.message : String(e));
    }
  };

  const carregarPlanilha = async () => {
    if (!(await bancoVazio(db))) {
      Alert.alert('Já existem dados', 'Só é possível carregar a planilha com o banco vazio.');
      return;
    }
    await carregarDadosPlanilha(db);
    Alert.alert('Pronto', 'Imóveis, contratos, IPTU e leituras de energia importados.');
  };

  return (
    <ScrollView style={s.tela} contentContainerStyle={s.conteudo}>
      <Card>
        <Titulo>Backup</Titulo>
        <Text style={{ color: cores.suave, marginBottom: 8 }}>
          Os dados ficam só neste aparelho. Exporte com frequência (Drive, WhatsApp, e-mail).
        </Text>
        <Botao titulo="Exportar backup (JSON)" onPress={exportar} />
        <Botao titulo="Restaurar backup" variante="secundario" onPress={importar} />
      </Card>
      <Card>
        <Titulo>Dados iniciais</Titulo>
        <Text style={{ color: cores.suave, marginBottom: 8 }}>
          Carrega imóveis, inquilinos, IPTU 2026 e o histórico de leituras da Celesc da planilha.
        </Text>
        <Botao titulo="Carregar dados da planilha" variante="secundario" onPress={carregarPlanilha} />
      </Card>
    </ScrollView>
  );
}
