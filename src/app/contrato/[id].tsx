import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, ScrollView } from 'react-native';
import { Alternar, Botao, Campo, Card, s } from '../../components/ui';
import { excluirContrato, obterContrato, salvarContrato } from '../../db/repo';
import { centavosParaTexto, parseBRL } from '../../domain/dinheiro';

const DATA = /^\d{4}-\d{2}-\d{2}$/;

export default function ContratoScreen() {
  const { id, imovelId } = useLocalSearchParams<{ id: string; imovelId?: string }>();
  const novo = id === 'novo';
  const db = useSQLiteContext();

  const [imovel, setImovel] = useState(Number(imovelId) || 0);
  const [inquilino, setInquilino] = useState('');
  const [cpf, setCpf] = useState('');
  const [telefone, setTelefone] = useState('');
  const [entrada, setEntrada] = useState('');
  const [saida, setSaida] = useState('');
  const [aluguel, setAluguel] = useState('');
  const [dia, setDia] = useState('10');
  const [mesReajuste, setMesReajuste] = useState('');
  const [repassaIptu, setRepassaIptu] = useState(false);
  const [repassaLixo, setRepassaLixo] = useState(false);
  const [ativo, setAtivo] = useState(true);

  useEffect(() => {
    if (novo) return;
    obterContrato(db, Number(id)).then((c) => {
      if (!c) return;
      setImovel(c.imovel_id);
      setInquilino(c.inquilino);
      setCpf(c.cpf ?? '');
      setTelefone(c.telefone ?? '');
      setEntrada(c.data_entrada ?? '');
      setSaida(c.data_saida ?? '');
      setAluguel(centavosParaTexto(c.valor_aluguel));
      setDia(String(c.dia_pagamento));
      setMesReajuste(c.mes_reajuste?.toString() ?? '');
      setRepassaIptu(!!c.repassa_iptu);
      setRepassaLixo(!!c.repassa_lixo);
      setAtivo(!!c.ativo);
    });
  }, [db, id, novo]);

  const salvar = async () => {
    const valor = parseBRL(aluguel || '0');
    const diaN = Number(dia);
    const mesN = mesReajuste ? Number(mesReajuste) : null;
    if (!inquilino.trim()) return Alert.alert('Informe o inquilino');
    if (valor == null) return Alert.alert('Valor do aluguel inválido');
    if (!(diaN >= 1 && diaN <= 31)) return Alert.alert('Dia de pagamento inválido');
    if (mesN != null && !(mesN >= 1 && mesN <= 12)) return Alert.alert('Mês de reajuste deve ser 1 a 12');
    if ((entrada && !DATA.test(entrada)) || (saida && !DATA.test(saida))) return Alert.alert('Datas no formato AAAA-MM-DD');

    await salvarContrato(db, {
      id: novo ? undefined : Number(id),
      imovel_id: imovel,
      inquilino: inquilino.trim(),
      cpf: cpf.trim() || null,
      telefone: telefone.trim() || null,
      data_entrada: entrada || null,
      data_saida: saida || null,
      valor_aluguel: valor,
      dia_pagamento: diaN,
      mes_reajuste: mesN,
      repassa_iptu: repassaIptu ? 1 : 0,
      repassa_lixo: repassaLixo ? 1 : 0,
      ativo: ativo ? 1 : 0,
    });
    router.back();
  };

  const excluir = () => Alert.alert('Excluir contrato', 'Remove também as cobranças dele. Para encerrar, prefira desativar.', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Excluir', style: 'destructive', onPress: async () => { await excluirContrato(db, Number(id)); router.back(); } },
  ]);

  return (
    <ScrollView style={s.tela} contentContainerStyle={s.conteudo} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: novo ? 'Novo contrato' : inquilino || 'Contrato' }} />
      <Card>
        <Campo rotulo="Inquilino" value={inquilino} onChangeText={setInquilino} />
        <Campo rotulo="CPF" value={cpf} onChangeText={setCpf} keyboardType="number-pad" />
        <Campo rotulo="Telefone" value={telefone} onChangeText={setTelefone} keyboardType="phone-pad" />
        <Campo rotulo="Entrada (AAAA-MM-DD)" value={entrada} onChangeText={setEntrada} />
        <Campo rotulo="Saída (AAAA-MM-DD)" value={saida} onChangeText={setSaida} />
        <Campo rotulo="Aluguel atual (R$)" value={aluguel} onChangeText={setAluguel} keyboardType="decimal-pad" />
        <Campo rotulo="Dia de pagamento" value={dia} onChangeText={setDia} keyboardType="number-pad" />
        <Campo rotulo="Mês de reajuste (1–12)" value={mesReajuste} onChangeText={setMesReajuste} keyboardType="number-pad" />
        <Alternar rotulo="Repassa IPTU" valor={repassaIptu} onChange={setRepassaIptu} />
        <Alternar rotulo="Repassa taxa de lixo" valor={repassaLixo} onChange={setRepassaLixo} />
        <Alternar rotulo="Ativo" valor={ativo} onChange={setAtivo} />
        <Botao titulo="Salvar" onPress={salvar} />
      </Card>
      {!novo && <Botao titulo="Excluir contrato" variante="perigo" onPress={excluir} />}
    </ScrollView>
  );
}
