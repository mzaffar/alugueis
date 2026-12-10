import type { SQLiteDatabase } from 'expo-sqlite';
import { salvarContrato, salvarImovel, salvarIptu } from '../db/repo';

/**
 * Dados iniciais extraídos da planilha "Contas Casa.xlsx" (abas Inquilinos, Celesc, IPTUs e Totais).
 * CPF não foi importado de propósito: preencha no cadastro do contrato.
 * Medidores: o grupo "Relógio 3" da planilha é a Casa 4, "Relógio 2" a Casa 2 e "Relógio 1" a Casa 1.
 */
const CELESC: { contas: [string, number | null][]; leituras: Record<string, [string, number][]> } = {"contas": [["2025-07", null], ["2025-08", 168677], ["2025-09", 7840], ["2025-10", 15910], ["2025-11", 54145], ["2025-12", 61991], ["2026-01", 60298], ["2026-02", 78506], ["2026-03", 74294], ["2026-04", 86978], ["2026-05", 70340], ["2026-06", 67869], ["2026-07", 63013], ["2026-08", 66032], ["2026-09", 68790], ["2026-10", 76513], ["2026-11", 81532]], "leituras": {"3A": [["2025-07", 5246], ["2025-08", 5404], ["2025-09", 5599], ["2025-10", 5757], ["2025-11", 5958], ["2025-12", 6011], ["2026-01", 6257], ["2026-02", 6484], ["2026-03", 6700], ["2026-04", 6858], ["2026-05", 6984], ["2026-06", 7212], ["2026-07", 7460], ["2026-08", 7770], ["2026-09", 7936], ["2026-10", 8041], ["2026-11", 8163]], "3B": [["2025-07", 4645], ["2025-08", 4666], ["2025-09", 4679], ["2025-10", 4689], ["2025-11", 4704], ["2025-12", 4710], ["2026-01", 4738], ["2026-02", 4764], ["2026-03", 4797], ["2026-04", 4820], ["2026-05", 4832], ["2026-06", 4879], ["2026-07", 4943], ["2026-08", 5023], ["2026-09", 5066], ["2026-10", 5079], ["2026-11", 5102]], "2A": [["2025-07", 18474], ["2025-08", 18485], ["2025-09", 18493], ["2025-10", 18500], ["2025-11", 18525], ["2025-12", 18554], ["2026-01", 18680], ["2026-02", 18805], ["2026-03", 18924], ["2026-04", 19041], ["2026-05", 19092], ["2026-06", 19188], ["2026-07", 19276], ["2026-08", 19390], ["2026-09", 19461], ["2026-10", 19493], ["2026-11", 19530]], "2B": [["2025-07", 18562], ["2025-08", 18835], ["2025-09", 19118], ["2025-10", 19333], ["2025-11", 19689], ["2025-12", 19869], ["2026-01", 20174], ["2026-02", 20497], ["2026-03", 20852], ["2026-04", 21111], ["2026-05", 21358], ["2026-06", 21765], ["2026-07", 22124], ["2026-08", 22757], ["2026-09", 23192], ["2026-10", 23410], ["2026-11", 23655]], "1": [["2025-07", 12241], ["2025-08", 12353], ["2025-09", 12457], ["2025-10", 12536], ["2025-11", 12664], ["2025-12", 12720], ["2026-01", 12882], ["2026-02", 13104], ["2026-03", 13388], ["2026-04", 13592], ["2026-05", 13694], ["2026-06", 13798], ["2026-07", 13879], ["2026-08", 14071], ["2026-09", 14215], ["2026-10", 14291], ["2026-11", 14434]]}};

export async function carregarDadosPlanilha(db: SQLiteDatabase) {
  await db.withTransactionAsync(async () => {
    const casa1 = await salvarImovel(db, { nome: 'Casa 1', conta_agua: '14482746', matricula_iptu: '53.52.062.177.002.150', area: 35, ativo: 1 });
    const casa2 = await salvarImovel(db, { nome: 'Casa 2', conta_agua: '14482738', matricula_iptu: '53.52.062.177.001.340', area: 179, ativo: 1 });
    const casa4 = await salvarImovel(db, { nome: 'Casa 4', conta_agua: '14482754', matricula_iptu: '53.52.062.177.005.680', area: 110, ativo: 1 });
    const casa5 = await salvarImovel(db, { nome: 'Casa 5', conta_agua: null, matricula_iptu: '53.52.062.177.003.040', area: 119, ativo: 1 });

    const base = { cpf: null, telefone: null, data_saida: null, ativo: 1 };
    await salvarContrato(db, { ...base, imovel_id: casa1, inquilino: 'Natacha', data_entrada: '2023-09-10', valor_aluguel: 160800, dia_pagamento: 10, mes_reajuste: 9, repassa_iptu: 0, repassa_lixo: 0 });
    await salvarContrato(db, { ...base, imovel_id: casa2, inquilino: 'Mauricio', data_entrada: null, valor_aluguel: 0, dia_pagamento: 10, mes_reajuste: null, repassa_iptu: 0, repassa_lixo: 0 });
    await salvarContrato(db, { ...base, imovel_id: casa4, inquilino: 'Juliana da Silva', data_entrada: '2024-09-14', valor_aluguel: 257075, dia_pagamento: 14, mes_reajuste: 9, repassa_iptu: 1, repassa_lixo: 1 });

    await salvarIptu(db, casa2, 2026, 111809, 50395);
    await salvarIptu(db, casa1, 2026, 14907, 50395);
    await salvarIptu(db, casa5, 2026, 66478, 50395);
    await salvarIptu(db, casa4, 2026, 57614, 50395);

    const medidores: Record<string, number> = {};
    for (const [chave, imovel, nome] of [
      ['3A', casa4, 'Relógio 3A'], ['3B', casa4, 'Relógio 3B'],
      ['2A', casa2, 'Relógio 2A'], ['2B', casa2, 'Relógio 2B'],
      ['1', casa1, 'Relógio 1'],
    ] as const) {
      const r = await db.runAsync('INSERT INTO medidores (imovel_id, nome) VALUES (?, ?)', imovel, nome);
      medidores[chave] = r.lastInsertRowId;
    }
    for (const [comp, valor] of CELESC.contas) {
      await db.runAsync('INSERT INTO contas_energia (competencia, valor_total) VALUES (?, ?)', comp, valor);
    }
    for (const [chave, lista] of Object.entries(CELESC.leituras)) {
      for (const [comp, valor] of lista) {
        await db.runAsync('INSERT INTO leituras (medidor_id, competencia, valor) VALUES (?,?,?)', medidores[chave], comp, valor);
      }
    }
  });
}
