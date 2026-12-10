import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { Alternar, Botao, Campo, Card, cores, Etiqueta, Linha, s, Titulo } from '../../components/ui';
import {
  adicionarMedidor, excluirImovel, excluirIptu, excluirMedidor, listarContratos, listarIptus, listarMedidores,
  obterImovel, salvarImovel, salvarIptu, type Contrato, type Iptu, type Medidor,
} from '../../db/repo';
import { formatarBRL, parseBRL } from '../../domain/dinheiro';

export default function ImovelScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const novo = id === 'novo';
  const db = useSQLiteContext();

  const [nome, setNome] = useState('');
  const [contaAgua, setContaAgua] = useState('');
  const [matricula, setMatricula] = useState('');
  const [area, setArea] = useState('');
  const [ativo, setAtivo] = useState(true);
  const [medidores, setMedidores] = useState<Medidor[]>([]);
  const [contratos, setContratos] = useState<Contrato[]>([]);
  const [iptus, setIptus] = useState<Iptu[]>([]);
  const [novoMedidor, setNovoMedidor] = useState('');
  const [iptuAno, setIptuAno] = useState(String(new Date().getFullYear()));
  const [iptuValor, setIptuValor] = useState('');
  const [tcrsValor, setTcrsValor] = useState('');

  const carregar = useCallback(async () => {
    if (novo) return;
    const i = await obterImovel(db, Number(id));
    if (!i) return;
    setNome(i.nome);
    setContaAgua(i.conta_agua ?? '');
    setMatricula(i.matricula_iptu ?? '');
    setArea(i.area?.toString() ?? '');
    setAtivo(!!i.ativo);
    setMedidores(await listarMedidores(db, i.id));
    setContratos(await listarContratos(db, i.id));
    setIptus(await listarIptus(db, i.id));
  }, [db, id, novo]);

  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

  const salvar = async () => {
    if (!nome.trim()) return Alert.alert('Informe o nome do imóvel');
    const novoId = await salvarImovel(db, {
      id: novo ? undefined : Number(id),
      nome: nome.trim(),
      conta_agua: contaAgua.trim() || null,
      matricula_iptu: matricula.trim() || null,
      area: area ? Number(area.replace(',', '.')) : null,
      ativo: ativo ? 1 : 0,
    });
    if (novo) router.replace(`/imovel/${novoId}`);
    else Alert.alert('Salvo');
  };

  const excluir = () => Alert.alert('Excluir imóvel', 'Remove também contratos, cobranças, medidores e leituras.', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Excluir', style: 'destructive', onPress: async () => { await excluirImovel(db, Number(id)); router.back(); } },
  ]);

  const addMedidor = async () => {
    if (!novoMedidor.trim()) return;
    await adicionarMedidor(db, Number(id), novoMedidor.trim());
    setNovoMedidor('');
    carregar();
  };

  const addIptu = async () => {
    const iptu = parseBRL(iptuValor);
    const tcrs = parseBRL(tcrsValor || '0');
    if (iptu == null || tcrs == null || !/^\d{4}$/.test(iptuAno)) return Alert.alert('Confira ano e valores');
    await salvarIptu(db, Number(id), Number(iptuAno), iptu, tcrs);
    setIptuValor('');
    setTcrsValor('');
    carregar();
  };

  return (
    <ScrollView style={s.tela} contentContainerStyle={s.conteudo} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: novo ? 'Novo imóvel' : nome || 'Imóvel' }} />
      <Card>
        <Campo rotulo="Nome" value={nome} onChangeText={setNome} placeholder="Casa 1" />
        <Campo rotulo="Conta de água (Casan)" value={contaAgua} onChangeText={setContaAgua} keyboardType="number-pad" />
        <Campo rotulo="Matrícula IPTU" value={matricula} onChangeText={setMatricula} />
        <Campo rotulo="Área (m²)" value={area} onChangeText={setArea} keyboardType="decimal-pad" />
        <Alternar rotulo="Ativo" valor={ativo} onChange={setAtivo} />
        <Botao titulo="Salvar" onPress={salvar} />
      </Card>

      {!novo && (
        <>
          <Card>
            <View style={s.linha}>
              <Titulo>Contratos</Titulo>
              <Pressable onPress={() => router.push(`/contrato/novo?imovelId=${id}`)}>
                <Text style={{ color: cores.primaria, fontWeight: '600' }}>+ Novo</Text>
              </Pressable>
            </View>
            {contratos.map((c) => (
              <Pressable key={c.id} onPress={() => router.push(`/contrato/${c.id}`)} style={{ paddingVertical: 6 }}>
                <View style={s.linha}>
                  <Text style={{ color: cores.texto }}>{c.inquilino} · {formatarBRL(c.valor_aluguel)}</Text>
                  <Etiqueta texto={c.ativo ? 'Ativo' : 'Encerrado'} cor={c.ativo ? cores.sucesso : cores.suave} />
                </View>
              </Pressable>
            ))}
          </Card>

          <Card>
            <Titulo>Medidores de energia</Titulo>
            {medidores.map((m) => (
              <View key={m.id} style={s.linha}>
                <Text style={{ color: cores.texto }}>{m.nome}</Text>
                <Pressable onPress={() => Alert.alert('Remover medidor', 'Apaga também as leituras dele.', [
                  { text: 'Cancelar', style: 'cancel' },
                  { text: 'Remover', style: 'destructive', onPress: async () => { await excluirMedidor(db, m.id); carregar(); } },
                ])}>
                  <Text style={{ color: cores.perigo }}>Remover</Text>
                </Pressable>
              </View>
            ))}
            <Campo rotulo="Novo medidor" value={novoMedidor} onChangeText={setNovoMedidor} placeholder="Relógio 1" />
            <Botao titulo="Adicionar medidor" variante="secundario" onPress={addMedidor} />
          </Card>

          <Card>
            <Titulo>IPTU / Taxa de lixo (anual)</Titulo>
            {iptus.map((i) => (
              <Pressable key={i.id} onLongPress={async () => { await excluirIptu(db, i.id); carregar(); }}>
                <Linha
                  rotulo={`${i.ano}: IPTU ${formatarBRL(i.valor_iptu)} + TCRS ${formatarBRL(i.valor_tcrs)}`}
                  valor={`${formatarBRL(Math.round((i.valor_iptu + i.valor_tcrs) / 12))}/mês`}
                />
              </Pressable>
            ))}
            <Campo rotulo="Ano" value={iptuAno} onChangeText={setIptuAno} keyboardType="number-pad" />
            <Campo rotulo="IPTU anual (R$)" value={iptuValor} onChangeText={setIptuValor} keyboardType="decimal-pad" />
            <Campo rotulo="TCRS / lixo anual (R$)" value={tcrsValor} onChangeText={setTcrsValor} keyboardType="decimal-pad" />
            <Botao titulo="Salvar ano" variante="secundario" onPress={addIptu} />
            <Text style={{ color: cores.suave, fontSize: 12 }}>Toque longo num ano para excluir.</Text>
          </Card>

          <Botao titulo="Excluir imóvel" variante="perigo" onPress={excluir} />
        </>
      )}
    </ScrollView>
  );
}
