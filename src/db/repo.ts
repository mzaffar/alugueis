import type { SQLiteDatabase } from 'expo-sqlite';
import { addMeses, anoDe, type Competencia } from '../domain/competencia';
import { calcularRateio, type ResultadoRateio } from '../domain/rateio';
import { TABELAS } from './schema';

// ---------- Tipos ----------
export type Imovel = {
  id: number;
  nome: string;
  conta_agua: string | null;
  matricula_iptu: string | null;
  area: number | null;
  ativo: number;
};
export type Medidor = { id: number; imovel_id: number; nome: string };
export type Contrato = {
  id: number;
  imovel_id: number;
  inquilino: string;
  cpf: string | null;
  telefone: string | null;
  data_entrada: string | null;
  data_saida: string | null;
  valor_aluguel: number;
  dia_pagamento: number;
  mes_reajuste: number | null;
  repassa_iptu: number;
  repassa_lixo: number;
  ativo: number;
};
export type Iptu = { id: number; imovel_id: number; ano: number; valor_iptu: number; valor_tcrs: number };
export type Cobranca = {
  id: number;
  contrato_id: number;
  competencia: string;
  aluguel: number;
  agua: number;
  energia: number;
  iptu: number;
  lixo: number;
  outros: number;
  obs: string | null;
  pago: number;
  data_pagamento: string | null;
};
export type CobrancaDetalhe = Cobranca & {
  inquilino: string;
  imovel: string;
  imovel_id: number;
  dia_pagamento: number;
  total: number;
};

// ---------- Imóveis ----------
export const listarImoveis = (db: SQLiteDatabase) =>
  db.getAllAsync<Imovel & { inquilino: string | null }>(`
    SELECT i.*, (SELECT c.inquilino FROM contratos c WHERE c.imovel_id = i.id AND c.ativo = 1 LIMIT 1) AS inquilino
    FROM imoveis i ORDER BY i.ativo DESC, i.nome`);

export const obterImovel = (db: SQLiteDatabase, id: number) =>
  db.getFirstAsync<Imovel>('SELECT * FROM imoveis WHERE id = ?', id);

export async function salvarImovel(db: SQLiteDatabase, i: Omit<Imovel, 'id'> & { id?: number }): Promise<number> {
  if (i.id) {
    await db.runAsync(
      'UPDATE imoveis SET nome=?, conta_agua=?, matricula_iptu=?, area=?, ativo=? WHERE id=?',
      i.nome, i.conta_agua, i.matricula_iptu, i.area, i.ativo, i.id,
    );
    return i.id;
  }
  const r = await db.runAsync(
    'INSERT INTO imoveis (nome, conta_agua, matricula_iptu, area, ativo) VALUES (?,?,?,?,?)',
    i.nome, i.conta_agua, i.matricula_iptu, i.area, i.ativo,
  );
  return r.lastInsertRowId;
}

export const excluirImovel = (db: SQLiteDatabase, id: number) => db.runAsync('DELETE FROM imoveis WHERE id = ?', id);

// ---------- Medidores ----------
export const listarMedidores = (db: SQLiteDatabase, imovelId?: number) =>
  imovelId
    ? db.getAllAsync<Medidor>('SELECT * FROM medidores WHERE imovel_id = ? ORDER BY nome', imovelId)
    : db.getAllAsync<Medidor & { imovel: string }>(`
        SELECT m.*, i.nome AS imovel FROM medidores m JOIN imoveis i ON i.id = m.imovel_id
        WHERE i.ativo = 1 ORDER BY i.nome, m.nome`);

export const adicionarMedidor = (db: SQLiteDatabase, imovelId: number, nome: string) =>
  db.runAsync('INSERT INTO medidores (imovel_id, nome) VALUES (?, ?)', imovelId, nome);

export const excluirMedidor = (db: SQLiteDatabase, id: number) => db.runAsync('DELETE FROM medidores WHERE id = ?', id);

// ---------- Contratos ----------
export const listarContratos = (db: SQLiteDatabase, imovelId: number) =>
  db.getAllAsync<Contrato>('SELECT * FROM contratos WHERE imovel_id = ? ORDER BY ativo DESC, data_entrada DESC', imovelId);

export const obterContrato = (db: SQLiteDatabase, id: number) =>
  db.getFirstAsync<Contrato>('SELECT * FROM contratos WHERE id = ?', id);

export async function salvarContrato(db: SQLiteDatabase, c: Omit<Contrato, 'id'> & { id?: number }): Promise<number> {
  const campos = [
    c.imovel_id, c.inquilino, c.cpf, c.telefone, c.data_entrada, c.data_saida, c.valor_aluguel,
    c.dia_pagamento, c.mes_reajuste, c.repassa_iptu, c.repassa_lixo, c.ativo,
  ];
  if (c.id) {
    await db.runAsync(
      `UPDATE contratos SET imovel_id=?, inquilino=?, cpf=?, telefone=?, data_entrada=?, data_saida=?, valor_aluguel=?,
       dia_pagamento=?, mes_reajuste=?, repassa_iptu=?, repassa_lixo=?, ativo=? WHERE id=?`,
      ...campos, c.id,
    );
    return c.id;
  }
  const r = await db.runAsync(
    `INSERT INTO contratos (imovel_id, inquilino, cpf, telefone, data_entrada, data_saida, valor_aluguel,
     dia_pagamento, mes_reajuste, repassa_iptu, repassa_lixo, ativo) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
    ...campos,
  );
  return r.lastInsertRowId;
}

export const excluirContrato = (db: SQLiteDatabase, id: number) => db.runAsync('DELETE FROM contratos WHERE id = ?', id);

export const contratosComReajuste = (db: SQLiteDatabase, mes: number) =>
  db.getAllAsync<Contrato & { imovel: string }>(
    `SELECT c.*, i.nome AS imovel FROM contratos c JOIN imoveis i ON i.id = c.imovel_id
     WHERE c.ativo = 1 AND c.mes_reajuste = ? AND c.valor_aluguel > 0`,
    mes,
  );

// ---------- IPTU ----------
export const listarIptus = (db: SQLiteDatabase, imovelId: number) =>
  db.getAllAsync<Iptu>('SELECT * FROM iptus WHERE imovel_id = ? ORDER BY ano DESC', imovelId);

export const salvarIptu = (db: SQLiteDatabase, imovelId: number, ano: number, iptu: number, tcrs: number) =>
  db.runAsync(
    `INSERT INTO iptus (imovel_id, ano, valor_iptu, valor_tcrs) VALUES (?,?,?,?)
     ON CONFLICT(imovel_id, ano) DO UPDATE SET valor_iptu = excluded.valor_iptu, valor_tcrs = excluded.valor_tcrs`,
    imovelId, ano, iptu, tcrs,
  );

export const excluirIptu = (db: SQLiteDatabase, id: number) => db.runAsync('DELETE FROM iptus WHERE id = ?', id);

// ---------- Energia ----------
export const listarContasEnergia = (db: SQLiteDatabase) =>
  db.getAllAsync<{ competencia: string; valor_total: number | null }>(
    'SELECT * FROM contas_energia ORDER BY competencia DESC',
  );

export async function obterEnergia(db: SQLiteDatabase, comp: Competencia) {
  const conta = await db.getFirstAsync<{ valor_total: number | null }>(
    'SELECT valor_total FROM contas_energia WHERE competencia = ?', comp,
  );
  const leituras = await db.getAllAsync<{
    medidor_id: number; medidor: string; imovel_id: number; imovel: string; atual: number | null; anterior: number | null;
  }>(
    `SELECT m.id AS medidor_id, m.nome AS medidor, i.id AS imovel_id, i.nome AS imovel,
       (SELECT valor FROM leituras WHERE medidor_id = m.id AND competencia = ?) AS atual,
       (SELECT valor FROM leituras WHERE medidor_id = m.id AND competencia = ?) AS anterior
     FROM medidores m JOIN imoveis i ON i.id = m.imovel_id
     WHERE i.ativo = 1 ORDER BY i.nome, m.nome`,
    comp, addMeses(comp, -1),
  );
  const rateio: ResultadoRateio = calcularRateio(
    conta?.valor_total ?? null,
    leituras.map((l) => ({ imovelId: l.imovel_id, medidorId: l.medidor_id, atual: l.atual, anterior: l.anterior })),
  );
  return { valorTotal: conta?.valor_total ?? null, leituras, rateio };
}

export async function salvarEnergia(
  db: SQLiteDatabase, comp: Competencia, valorTotal: number | null, leituras: { medidorId: number; valor: number | null }[],
) {
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO contas_energia (competencia, valor_total) VALUES (?, ?)
       ON CONFLICT(competencia) DO UPDATE SET valor_total = excluded.valor_total`,
      comp, valorTotal,
    );
    for (const l of leituras) {
      if (l.valor == null) {
        await db.runAsync('DELETE FROM leituras WHERE medidor_id = ? AND competencia = ?', l.medidorId, comp);
      } else {
        await db.runAsync(
          `INSERT INTO leituras (medidor_id, competencia, valor) VALUES (?,?,?)
           ON CONFLICT(medidor_id, competencia) DO UPDATE SET valor = excluded.valor`,
          l.medidorId, comp, l.valor,
        );
      }
    }
  });
}

/** Valor de energia de cada imóvel para uma competência (null se o rateio estiver incompleto). */
async function energiaPorImovel(db: SQLiteDatabase, comp: Competencia): Promise<Map<number, number>> {
  const { rateio } = await obterEnergia(db, comp);
  const m = new Map<number, number>();
  if (rateio.completo) for (const i of rateio.itens) m.set(i.imovelId, i.valor ?? 0);
  return m;
}

// ---------- Cobranças ----------
const SELECT_COBRANCA = `
  SELECT cb.*, c.inquilino, c.dia_pagamento, i.nome AS imovel, i.id AS imovel_id,
    (cb.aluguel + cb.agua + cb.energia + cb.iptu + cb.lixo + cb.outros) AS total
  FROM cobrancas cb
  JOIN contratos c ON c.id = cb.contrato_id
  JOIN imoveis i ON i.id = c.imovel_id`;

export const listarCobrancas = (db: SQLiteDatabase, comp: Competencia) =>
  db.getAllAsync<CobrancaDetalhe>(`${SELECT_COBRANCA} WHERE cb.competencia = ? ORDER BY i.nome`, comp);

export const obterCobranca = (db: SQLiteDatabase, id: number) =>
  db.getFirstAsync<CobrancaDetalhe>(`${SELECT_COBRANCA} WHERE cb.id = ?`, id);

export const salvarCobranca = (db: SQLiteDatabase, c: Cobranca) =>
  db.runAsync(
    `UPDATE cobrancas SET aluguel=?, agua=?, energia=?, iptu=?, lixo=?, outros=?, obs=?, pago=?, data_pagamento=? WHERE id=?`,
    c.aluguel, c.agua, c.energia, c.iptu, c.lixo, c.outros, c.obs, c.pago, c.data_pagamento, c.id,
  );

export const marcarPago = (db: SQLiteDatabase, id: number, pago: boolean) =>
  db.runAsync(
    'UPDATE cobrancas SET pago = ?, data_pagamento = ? WHERE id = ?',
    pago ? 1 : 0, pago ? new Date().toISOString().slice(0, 10) : null, id,
  );

export const excluirCobranca = (db: SQLiteDatabase, id: number) => db.runAsync('DELETE FROM cobrancas WHERE id = ?', id);

/**
 * Cria as cobranças do mês para cada contrato ativo que ainda não tem.
 * - Energia: rateio da conta do mês ANTERIOR (a conta que chega e é repassada no aluguel seguinte).
 * - IPTU / lixo (TCRS): valor anual do imóvel / 12, se o contrato repassa.
 * - Água: copia o valor do mês anterior como estimativa (ajuste quando chegar a conta).
 * Cobranças já existentes e não pagas têm a energia atualizada (útil quando a leitura é lançada depois).
 */
export async function gerarCobrancas(db: SQLiteDatabase, comp: Competencia): Promise<{ criadas: number; atualizadas: number }> {
  const energia = await energiaPorImovel(db, addMeses(comp, -1));
  const contratos = await db.getAllAsync<Contrato>('SELECT * FROM contratos WHERE ativo = 1');
  let criadas = 0;
  let atualizadas = 0;

  await db.withTransactionAsync(async () => {
    for (const c of contratos) {
      const existente = await db.getFirstAsync<Cobranca>(
        'SELECT * FROM cobrancas WHERE contrato_id = ? AND competencia = ?', c.id, comp,
      );
      const valorEnergia = energia.get(c.imovel_id);

      if (existente) {
        if (!existente.pago && valorEnergia != null && existente.energia !== valorEnergia) {
          await db.runAsync('UPDATE cobrancas SET energia = ? WHERE id = ?', valorEnergia, existente.id);
          atualizadas++;
        }
        continue;
      }

      const iptu = await db.getFirstAsync<Iptu>(
        'SELECT * FROM iptus WHERE imovel_id = ? AND ano <= ? ORDER BY ano DESC LIMIT 1', c.imovel_id, anoDe(comp),
      );
      const anterior = await db.getFirstAsync<{ agua: number }>(
        'SELECT agua FROM cobrancas WHERE contrato_id = ? AND competencia < ? ORDER BY competencia DESC LIMIT 1',
        c.id, comp,
      );
      await db.runAsync(
        `INSERT INTO cobrancas (contrato_id, competencia, aluguel, agua, energia, iptu, lixo) VALUES (?,?,?,?,?,?,?)`,
        c.id, comp, c.valor_aluguel, anterior?.agua ?? 0, valorEnergia ?? 0,
        c.repassa_iptu && iptu ? Math.round(iptu.valor_iptu / 12) : 0,
        c.repassa_lixo && iptu ? Math.round(iptu.valor_tcrs / 12) : 0,
      );
      criadas++;
    }
  });
  return { criadas, atualizadas };
}

// ---------- Backup ----------
export async function exportarTudo(db: SQLiteDatabase) {
  const dados: Record<string, unknown[]> = {};
  for (const t of TABELAS) dados[t] = await db.getAllAsync(`SELECT * FROM ${t}`);
  const v = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  return { app: 'app-alugueis', versaoSchema: v?.user_version ?? 0, exportadoEm: new Date().toISOString(), dados };
}

export async function importarTudo(db: SQLiteDatabase, backup: { dados: Record<string, Record<string, unknown>[]> }) {
  await db.withTransactionAsync(async () => {
    for (const t of [...TABELAS].reverse()) await db.runAsync(`DELETE FROM ${t}`);
    for (const t of TABELAS) {
      for (const row of backup.dados[t] ?? []) {
        const cols = Object.keys(row);
        await db.runAsync(
          `INSERT INTO ${t} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`,
          cols.map((k) => row[k] as string | number | null),
        );
      }
    }
  });
}

export async function bancoVazio(db: SQLiteDatabase) {
  const r = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM imoveis');
  return (r?.n ?? 0) === 0;
}
