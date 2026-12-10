import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { Botao, Campo, Card, cores, Linha, s, Titulo } from '../../components/ui';
import { obterEnergia, salvarEnergia } from '../../db/repo';
import { nomeCompetencia } from '../../domain/competencia';
import { centavosParaTexto, formatarBRL, parseBRL } from '../../domain/dinheiro';
import { calcularRateio } from '../../domain/rateio';

type Leitura = Awaited<ReturnType<typeof obterEnergia>>['leituras'][number];

export default function EnergiaCompetenciaScreen() {
  const { competencia } = useLocalSearchParams<{ competencia: string }>();
  const db = useSQLiteContext();
  const [total, setTotal] = useState('');
  const [leituras, setLeituras] = useState<Leitura[]>([]);
  const [valores, setValores] = useState<Record<number, string>>({});

  useEffect(() => {
    obterEnergia(db, competencia).then((e) => {
      setTotal(centavosParaTexto(e.valorTotal));
      setLeituras(e.leituras);
      setValores(Object.fromEntries(e.leituras.map((l) => [l.medidor_id, l.atual?.toString() ?? ''])));
    });
  }, [db, competencia]);

  const lerInt = (t: string | undefined) => (t && /^\d+$/.test(t.trim()) ? Number(t.trim()) : null);

  // Prévia ao vivo do rateio enquanto o usuário digita
  const rateio = useMemo(() => calcularRateio(
    parseBRL(total),
    leituras.map((l) => ({ imovelId: l.imovel_id, medidorId: l.medidor_id, atual: lerInt(valores[l.medidor_id]), anterior: l.anterior })),
  ), [total, leituras, valores]);

  const nomesImovel = new Map(leituras.map((l) => [l.imovel_id, l.imovel]));

  const salvar = async () => {
    const valorTotal = total.trim() ? parseBRL(total) : null;
    if (total.trim() && valorTotal == null) return Alert.alert('Valor inválido', 'Confira o total da conta.');
    await salvarEnergia(db, competencia, valorTotal, leituras.map((l) => ({ medidorId: l.medidor_id, valor: lerInt(valores[l.medidor_id]) })));
    Alert.alert('Salvo', 'Gere/atualize as cobranças do mês seguinte para repassar a energia.');
  };

  return (
    <ScrollView style={s.tela} contentContainerStyle={s.conteudo} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: `Energia · ${nomeCompetencia(competencia)}` }} />
      <Card>
        <Campo rotulo="Total da conta (R$)" value={total} onChangeText={setTotal} keyboardType="decimal-pad" placeholder="0,00" />
      </Card>

      <Card>
        <Titulo>Leituras (kWh)</Titulo>
        {leituras.length === 0 && <Text style={{ color: cores.suave }}>Cadastre medidores nos imóveis.</Text>}
        {leituras.map((l) => (
          <View key={l.medidor_id}>
            <Campo
              rotulo={`${l.imovel} · ${l.medidor}  (anterior: ${l.anterior ?? '—'})`}
              value={valores[l.medidor_id] ?? ''}
              onChangeText={(t) => setValores((v) => ({ ...v, [l.medidor_id]: t }))}
              keyboardType="number-pad"
            />
          </View>
        ))}
      </Card>

      <Card>
        <Titulo>Rateio</Titulo>
        {rateio.itens.map((i) => (
          <Linha
            key={i.imovelId}
            rotulo={`${nomesImovel.get(i.imovelId)} · ${i.consumo ?? '—'} kWh · ${i.percentual != null ? i.percentual.toFixed(2) + '%' : '—'}`}
            valor={formatarBRL(i.valor)}
          />
        ))}
        <Linha rotulo={`Consumo total: ${rateio.consumoTotal} kWh`} valor={rateio.completo ? 'OK' : 'Incompleto'} forte />
      </Card>

      <Botao titulo="Salvar" onPress={salvar} />
    </ScrollView>
  );
}
