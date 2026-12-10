/** Competência no formato 'YYYY-MM'. */
export type Competencia = string;

export const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

export function competenciaAtual(d = new Date()): Competencia {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function addMeses(c: Competencia, n: number): Competencia {
  const [y, m] = c.split('-').map(Number);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
}

export function mesDe(c: Competencia): number {
  return Number(c.split('-')[1]);
}

export function anoDe(c: Competencia): number {
  return Number(c.split('-')[0]);
}

export function nomeCompetencia(c: Competencia): string {
  return `${MESES[mesDe(c) - 1]} ${anoDe(c)}`;
}
