import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addMeses, nomeCompetencia } from './competencia.ts';
import { centavosParaTexto, formatarBRL, parseBRL } from './dinheiro.ts';
import { calcularRateio } from './rateio.ts';

// Nov/26 x Out/26 da planilha: Casa 4 = relógios 3A+3B, Casa 2 = 2A+2B, Casa 1 = relógio 1.
const LEITURAS = [
  { imovelId: 4, medidorId: 1, anterior: 8041, atual: 8163 },
  { imovelId: 4, medidorId: 2, anterior: 5079, atual: 5102 },
  { imovelId: 2, medidorId: 3, anterior: 19493, atual: 19530 },
  { imovelId: 2, medidorId: 4, anterior: 23410, atual: 23655 },
  { imovelId: 1, medidorId: 5, anterior: 14291, atual: 14434 },
];

test('rateio bate com a planilha (Nov/26, conta R$ 815,32)', () => {
  const r = calcularRateio(81532, LEITURAS);
  assert.equal(r.completo, true);
  assert.equal(r.consumoTotal, 145 + 282 + 143);
  const valor = (id: number) => r.itens.find((i) => i.imovelId === id)!.valor!;
  // Planilha: ROUND(total * ROUND(pct, 2) / 100, 2). O arredondamento do % na planilha gera diferença de poucos centavos.
  const planilha = (consumo: number) => Math.round(81532 * Math.round((consumo * 10000) / 570) / 10000);
  assert.ok(Math.abs(valor(4) - planilha(145)) <= 5);
  assert.ok(Math.abs(valor(2) - planilha(282)) <= 5);
  assert.ok(Math.abs(valor(1) - planilha(143)) <= 5);
  assert.equal(valor(1) + valor(2) + valor(4), 81532); // soma fecha exatamente
});

test('rateio incompleto quando falta leitura ou total', () => {
  assert.equal(calcularRateio(81532, [...LEITURAS.slice(0, 4), { ...LEITURAS[4], atual: null }]).completo, false);
  assert.equal(calcularRateio(null, LEITURAS).completo, false);
});

test('dinheiro', () => {
  assert.equal(parseBRL('1.608,00'), 160800);
  assert.equal(parseBRL('2570.75'), 257075);
  assert.equal(parseBRL('R$ 70'), 7000);
  assert.equal(parseBRL('abc'), null);
  assert.equal(formatarBRL(257075), 'R$ 2.570,75');
  assert.equal(formatarBRL(-5), '-R$ 0,05');
  assert.equal(centavosParaTexto(160800), '1608,00');
});

test('competência', () => {
  assert.equal(addMeses('2026-12', 1), '2027-01');
  assert.equal(addMeses('2026-01', -1), '2025-12');
  assert.equal(nomeCompetencia('2026-03'), 'Março 2026');
});
