import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { Botao, Card, cores, Etiqueta, Linha, s, SeletorMes, Titulo, Vazio } from '../../components/ui';
import {
  contratosComReajuste, gerarCobrancas, listarCobrancas, marcarPago, type CobrancaDetalhe, type Contrato,
} from '../../db/repo';
import { competenciaAtual, mesDe, nomeCompetencia } from '../../domain/competencia';
import { formatarBRL } from '../../domain/dinheiro';

function atrasada(c: CobrancaDetalhe): boolean {
  if (c.pago) return false;
  const [y, m] = c.competencia.split('-').map(Number);
  const vencimento = new Date(y, m - 1, c.dia_pagamento, 23, 59);
  return new Date() > vencimento;
}

export default function MesScreen() {
  const db = useSQLiteContext();
  const [comp, setComp] = useState(competenciaAtual());
  const [cobrancas, setCobrancas] = useState<CobrancaDetalhe[]>([]);
  const [reajustes, setReajustes] = useState<(Contrato & { imovel: string })[]>([]);

  const carregar = useCallback(async () => {
    setCobrancas(await listarCobrancas(db, comp));
    setReajustes(await contratosComReajuste(db, mesDe(comp)));
  }, [db, comp]);

  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

  const gerar = async () => {
    const r = await gerarCobrancas(db, comp);
    Alert.alert('Cobranças', `${r.criadas} criada(s), ${r.atualizadas} com energia atualizada.`);
    carregar();
  };

  const alternarPago = async (c: CobrancaDetalhe) => {
    await marcarPago(db, c.id, !c.pago);
    carregar();
  };

  const previsto = cobrancas.reduce((t, c) => t + c.total, 0);
  const recebido = cobrancas.filter((c) => c.pago).reduce((t, c) => t + c.total, 0);

  return (
    <ScrollView style={s.tela} contentContainerStyle={s.conteudo}>
      <SeletorMes valor={comp} onChange={setComp} />

      <Card>
        <Linha rotulo="Previsto" valor={formatarBRL(previsto)} />
        <Linha rotulo="Recebido" valor={formatarBRL(recebido)} />
        <Linha rotulo="Pendente" valor={formatarBRL(previsto - recebido)} forte />
      </Card>

      {reajustes.map((r) => (
        <Pressable key={r.id} onPress={() => router.push(`/contrato/${r.id}`)}>
          <Card style={{ borderColor: cores.alerta }}>
            <Text style={{ color: cores.alerta, fontWeight: '600' }}>
              Reajuste em {nomeCompetencia(comp).split(' ')[0]}: {r.imovel} · {r.inquilino} ({formatarBRL(r.valor_aluguel)})
            </Text>
          </Card>
        </Pressable>
      ))}

      <Botao titulo={cobrancas.length ? 'Atualizar cobranças do mês' : 'Gerar cobranças do mês'} onPress={gerar} />

      {cobrancas.length === 0 && <Vazio texto="Nenhuma cobrança neste mês." />}

      {cobrancas.map((c) => (
        <Pressable key={c.id} onPress={() => router.push(`/cobranca/${c.id}`)}>
          <Card>
            <View style={[s.linha, { marginBottom: 4 }]}>
              <Titulo>{c.imovel} · {c.inquilino}</Titulo>
              {c.pago ? <Etiqueta texto="Pago" cor={cores.sucesso} />
                : atrasada(c) ? <Etiqueta texto="Atrasado" cor={cores.perigo} />
                : <Etiqueta texto={`Vence dia ${c.dia_pagamento}`} cor={cores.suave} />}
            </View>
            {c.aluguel > 0 && <Linha rotulo="Aluguel" valor={formatarBRL(c.aluguel)} />}
            <Linha rotulo="Água (Casan)" valor={formatarBRL(c.agua)} />
            <Linha rotulo="Energia (Celesc)" valor={formatarBRL(c.energia)} />
            {c.iptu > 0 && <Linha rotulo="IPTU" valor={formatarBRL(c.iptu)} />}
            {c.lixo > 0 && <Linha rotulo="Taxa de lixo" valor={formatarBRL(c.lixo)} />}
            {c.outros > 0 && <Linha rotulo="Outros" valor={formatarBRL(c.outros)} />}
            <Linha rotulo="Total" valor={formatarBRL(c.total)} forte />
            <View style={{ marginTop: 8 }}>
              <Botao
                titulo={c.pago ? 'Desmarcar pagamento' : 'Marcar como pago'}
                variante={c.pago ? 'secundario' : 'primario'}
                onPress={() => alternarPago(c)}
              />
            </View>
          </Card>
        </Pressable>
      ))}
    </ScrollView>
  );
}
