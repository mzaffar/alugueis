import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView } from 'react-native';
import { Botao, Card, Linha, s, Vazio } from '../../components/ui';
import { listarContasEnergia } from '../../db/repo';
import { addMeses, competenciaAtual, nomeCompetencia } from '../../domain/competencia';
import { formatarBRL } from '../../domain/dinheiro';

export default function EnergiaScreen() {
  const db = useSQLiteContext();
  const [contas, setContas] = useState<{ competencia: string; valor_total: number | null }[]>([]);

  useFocusEffect(useCallback(() => { listarContasEnergia(db).then(setContas); }, [db]));

  const proxima = contas.length ? addMeses(contas[0].competencia, 1) : competenciaAtual();

  return (
    <ScrollView style={s.tela} contentContainerStyle={s.conteudo}>
      <Botao titulo={`Lançar ${nomeCompetencia(proxima)}`} onPress={() => router.push(`/energia/${proxima}`)} />
      {contas.length === 0 && <Vazio texto="Nenhuma conta lançada." />}
      {contas.map((c) => (
        <Pressable key={c.competencia} onPress={() => router.push(`/energia/${c.competencia}`)}>
          <Card>
            <Linha rotulo={nomeCompetencia(c.competencia)} valor={formatarBRL(c.valor_total)} forte />
          </Card>
        </Pressable>
      ))}
    </ScrollView>
  );
}
