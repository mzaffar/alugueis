import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, ScrollView } from 'react-native';
import { Alternar, Botao, Campo, Card, Linha, s, Titulo } from '../../components/ui';
import { excluirCobranca, obterCobranca, salvarCobranca, type CobrancaDetalhe } from '../../db/repo';
import { nomeCompetencia } from '../../domain/competencia';
import { centavosParaTexto, formatarBRL, parseBRL } from '../../domain/dinheiro';

const CAMPOS = [
  ['aluguel', 'Aluguel'],
  ['agua', 'Água (Casan)'],
  ['energia', 'Energia (Celesc)'],
  ['iptu', 'IPTU'],
  ['lixo', 'Taxa de lixo'],
  ['outros', 'Outros'],
] as const;
type CampoValor = (typeof CAMPOS)[number][0];

export default function CobrancaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const [c, setC] = useState<CobrancaDetalhe | null>(null);
  const [valores, setValores] = useState<Record<CampoValor, string>>({} as Record<CampoValor, string>);
  const [obs, setObs] = useState('');
  const [pago, setPago] = useState(false);
  const [dataPgto, setDataPgto] = useState('');

  useEffect(() => {
    obterCobranca(db, Number(id)).then((r) => {
      if (!r) return;
      setC(r);
      setValores(Object.fromEntries(CAMPOS.map(([k]) => [k, centavosParaTexto(r[k])])) as Record<CampoValor, string>);
      setObs(r.obs ?? '');
      setPago(!!r.pago);
      setDataPgto(r.data_pagamento ?? '');
    });
  }, [db, id]);

  if (!c) return null;

  const parsed = Object.fromEntries(CAMPOS.map(([k]) => [k, parseBRL(valores[k] || '0')])) as Record<CampoValor, number | null>;
  const total = Object.values(parsed).reduce<number>((t, v) => t + (v ?? 0), 0);

  const salvar = async () => {
    if (Object.values(parsed).some((v) => v == null)) return Alert.alert('Há valores inválidos');
    await salvarCobranca(db, {
      ...c,
      ...(parsed as Record<CampoValor, number>),
      obs: obs.trim() || null,
      pago: pago ? 1 : 0,
      data_pagamento: pago ? dataPgto || new Date().toISOString().slice(0, 10) : null,
    });
    router.back();
  };

  const excluir = () => Alert.alert('Excluir cobrança', 'Você pode gerá-la de novo pela tela do mês.', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Excluir', style: 'destructive', onPress: async () => { await excluirCobranca(db, c.id); router.back(); } },
  ]);

  return (
    <ScrollView style={s.tela} contentContainerStyle={s.conteudo} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: `${c.imovel} · ${nomeCompetencia(c.competencia)}` }} />
      <Card>
        <Titulo>{c.inquilino}</Titulo>
        {CAMPOS.map(([k, rotulo]) => (
          <Campo
            key={k}
            rotulo={`${rotulo} (R$)`}
            value={valores[k] ?? ''}
            onChangeText={(t) => setValores((v) => ({ ...v, [k]: t }))}
            keyboardType="decimal-pad"
          />
        ))}
        <Campo rotulo="Observação" value={obs} onChangeText={setObs} multiline />
        <Linha rotulo="Total" valor={formatarBRL(total)} forte />
      </Card>
      <Card>
        <Alternar rotulo="Pago" valor={pago} onChange={setPago} />
        {pago && <Campo rotulo="Data do pagamento (AAAA-MM-DD)" value={dataPgto} onChangeText={setDataPgto} placeholder="hoje" />}
      </Card>
      <Botao titulo="Salvar" onPress={salvar} />
      <Botao titulo="Excluir cobrança" variante="perigo" onPress={excluir} />
    </ScrollView>
  );
}
