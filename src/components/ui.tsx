import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';
import { addMeses, nomeCompetencia, type Competencia } from '../domain/competencia';

export const cores = {
  fundo: '#F4F5F7',
  card: '#FFFFFF',
  texto: '#1B1F24',
  suave: '#6B7280',
  borda: '#E2E4E8',
  primaria: '#1F6FEB',
  sucesso: '#1A7F37',
  perigo: '#CF222E',
  alerta: '#9A6700',
};

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Titulo({ children }: { children: ReactNode }) {
  return <Text style={s.titulo}>{children}</Text>;
}

export function Linha({ rotulo, valor, forte }: { rotulo: string; valor: string; forte?: boolean }) {
  return (
    <View style={s.linha}>
      <Text style={[s.rotulo, forte && s.forte]}>{rotulo}</Text>
      <Text style={[s.valor, forte && s.forte]}>{valor}</Text>
    </View>
  );
}

export function Botao({
  titulo, onPress, variante = 'primario', desabilitado,
}: { titulo: string; onPress: () => void; variante?: 'primario' | 'secundario' | 'perigo'; desabilitado?: boolean }) {
  const bg = variante === 'primario' ? cores.primaria : variante === 'perigo' ? cores.perigo : cores.card;
  const fg = variante === 'secundario' ? cores.primaria : '#fff';
  return (
    <Pressable
      onPress={onPress}
      disabled={desabilitado}
      style={({ pressed }) => [s.botao, { backgroundColor: bg, opacity: desabilitado ? 0.5 : pressed ? 0.8 : 1 },
        variante === 'secundario' && { borderWidth: 1, borderColor: cores.borda }]}
    >
      <Text style={[s.botaoTexto, { color: fg }]}>{titulo}</Text>
    </Pressable>
  );
}

export function Campo({ rotulo, ...props }: { rotulo: string } & TextInputProps) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={s.campoRotulo}>{rotulo}</Text>
      <TextInput placeholderTextColor="#9CA3AF" style={s.input} {...props} />
    </View>
  );
}

export function Alternar({ rotulo, valor, onChange }: { rotulo: string; valor: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={[s.linha, { marginBottom: 12 }]}>
      <Text style={s.campoRotulo}>{rotulo}</Text>
      <Switch value={valor} onValueChange={onChange} />
    </View>
  );
}

export function SeletorMes({ valor, onChange }: { valor: Competencia; onChange: (c: Competencia) => void }) {
  return (
    <View style={s.seletor}>
      <Pressable hitSlop={12} onPress={() => onChange(addMeses(valor, -1))}><Text style={s.seta}>‹</Text></Pressable>
      <Text style={s.seletorTexto}>{nomeCompetencia(valor)}</Text>
      <Pressable hitSlop={12} onPress={() => onChange(addMeses(valor, 1))}><Text style={s.seta}>›</Text></Pressable>
    </View>
  );
}

export function Etiqueta({ texto, cor }: { texto: string; cor: string }) {
  return (
    <View style={{ backgroundColor: cor + '1A', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 }}>
      <Text style={{ color: cor, fontSize: 12, fontWeight: '600' }}>{texto}</Text>
    </View>
  );
}

export function Vazio({ texto }: { texto: string }) {
  return <Text style={{ color: cores.suave, textAlign: 'center', marginVertical: 24 }}>{texto}</Text>;
}

export const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { padding: 16, gap: 12, paddingBottom: 48 },
  card: { backgroundColor: cores.card, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: cores.borda, gap: 4 },
  titulo: { fontSize: 16, fontWeight: '700', color: cores.texto, marginBottom: 4 },
  linha: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 2 },
  rotulo: { color: cores.suave, fontSize: 14 },
  valor: { color: cores.texto, fontSize: 14, fontVariant: ['tabular-nums'] },
  forte: { fontWeight: '700', color: cores.texto },
  botao: { borderRadius: 10, paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center' },
  botaoTexto: { fontWeight: '600', fontSize: 15 },
  campoRotulo: { fontSize: 13, color: cores.suave, marginBottom: 4 },
  input: {
    backgroundColor: cores.card, borderWidth: 1, borderColor: cores.borda, borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: cores.texto,
  },
  seletor: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  seletorTexto: { fontSize: 18, fontWeight: '700', color: cores.texto },
  seta: { fontSize: 32, color: cores.primaria, paddingHorizontal: 12 },
});
