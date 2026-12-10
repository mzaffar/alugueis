import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text } from 'react-native';
import { Botao, Card, cores, s, Titulo, Vazio } from '../../components/ui';
import { listarImoveis, type Imovel } from '../../db/repo';

export default function ImoveisScreen() {
  const db = useSQLiteContext();
  const [imoveis, setImoveis] = useState<(Imovel & { inquilino: string | null })[]>([]);

  useFocusEffect(useCallback(() => { listarImoveis(db).then(setImoveis); }, [db]));

  return (
    <ScrollView style={s.tela} contentContainerStyle={s.conteudo}>
      <Botao titulo="Novo imóvel" onPress={() => router.push('/imovel/novo')} />
      {imoveis.length === 0 && <Vazio texto="Nenhum imóvel cadastrado. Em Mais, dá para carregar os dados da planilha." />}
      {imoveis.map((i) => (
        <Pressable key={i.id} onPress={() => router.push(`/imovel/${i.id}`)}>
          <Card style={{ opacity: i.ativo ? 1 : 0.5 }}>
            <Titulo>{i.nome}</Titulo>
            <Text style={{ color: i.inquilino ? cores.texto : cores.suave }}>{i.inquilino ?? 'Vago'}</Text>
          </Card>
        </Pressable>
      ))}
    </ScrollView>
  );
}
