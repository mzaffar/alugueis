import type { SQLiteDatabase } from 'expo-sqlite';

/**
 * Migrações sequenciais. Nunca edite uma migração já publicada:
 * adicione uma nova no fim do array. A versão fica em PRAGMA user_version.
 * Valores monetários em centavos (INTEGER); competência em 'YYYY-MM'.
 */
const MIGRACOES: string[] = [
  `
  CREATE TABLE imoveis (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    conta_agua TEXT,
    matricula_iptu TEXT,
    area REAL,
    ativo INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE medidores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    imovel_id INTEGER NOT NULL REFERENCES imoveis(id) ON DELETE CASCADE,
    nome TEXT NOT NULL
  );

  CREATE TABLE contratos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    imovel_id INTEGER NOT NULL REFERENCES imoveis(id) ON DELETE CASCADE,
    inquilino TEXT NOT NULL,
    cpf TEXT,
    telefone TEXT,
    data_entrada TEXT,
    data_saida TEXT,
    valor_aluguel INTEGER NOT NULL DEFAULT 0,
    dia_pagamento INTEGER NOT NULL DEFAULT 10,
    mes_reajuste INTEGER,
    repassa_iptu INTEGER NOT NULL DEFAULT 0,
    repassa_lixo INTEGER NOT NULL DEFAULT 0,
    ativo INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE iptus (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    imovel_id INTEGER NOT NULL REFERENCES imoveis(id) ON DELETE CASCADE,
    ano INTEGER NOT NULL,
    valor_iptu INTEGER NOT NULL DEFAULT 0,
    valor_tcrs INTEGER NOT NULL DEFAULT 0,
    UNIQUE (imovel_id, ano)
  );

  CREATE TABLE contas_energia (
    competencia TEXT PRIMARY KEY,
    valor_total INTEGER
  );

  CREATE TABLE leituras (
    medidor_id INTEGER NOT NULL REFERENCES medidores(id) ON DELETE CASCADE,
    competencia TEXT NOT NULL,
    valor INTEGER NOT NULL,
    PRIMARY KEY (medidor_id, competencia)
  );

  CREATE TABLE cobrancas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    contrato_id INTEGER NOT NULL REFERENCES contratos(id) ON DELETE CASCADE,
    competencia TEXT NOT NULL,
    aluguel INTEGER NOT NULL DEFAULT 0,
    agua INTEGER NOT NULL DEFAULT 0,
    energia INTEGER NOT NULL DEFAULT 0,
    iptu INTEGER NOT NULL DEFAULT 0,
    lixo INTEGER NOT NULL DEFAULT 0,
    outros INTEGER NOT NULL DEFAULT 0,
    obs TEXT,
    pago INTEGER NOT NULL DEFAULT 0,
    data_pagamento TEXT,
    UNIQUE (contrato_id, competencia)
  );

  CREATE INDEX idx_cobrancas_comp ON cobrancas(competencia);
  CREATE INDEX idx_leituras_comp ON leituras(competencia);
  `,
];

export const TABELAS = ['imoveis', 'medidores', 'contratos', 'iptus', 'contas_energia', 'leituras', 'cobrancas'] as const;

export async function migrar(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let versao = row?.user_version ?? 0;
  while (versao < MIGRACOES.length) {
    const sql = MIGRACOES[versao];
    const proxima = versao + 1;
    await db.withTransactionAsync(async () => {
      await db.execAsync(sql);
      await db.execAsync(`PRAGMA user_version = ${proxima}`);
    });
    versao = proxima;
  }
}
