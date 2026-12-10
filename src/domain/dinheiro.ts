/** Valores monetários são sempre inteiros em centavos. */

export function formatarBRL(centavos: number | null | undefined): string {
  if (centavos == null) return '—';
  const neg = centavos < 0;
  const abs = Math.abs(Math.round(centavos));
  const reais = Math.floor(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const cents = String(abs % 100).padStart(2, '0');
  return `${neg ? '-' : ''}R$ ${reais},${cents}`;
}

/** Aceita "1.608,00", "1608,5", "1608.50", "R$ 70". Retorna null se inválido. */
export function parseBRL(texto: string): number | null {
  let s = texto.replace(/R\$|\s/g, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n * 100) : null;
}

/** Valor para edição em campo de texto (sem símbolo). */
export function centavosParaTexto(centavos: number | null | undefined): string {
  if (centavos == null) return '';
  return (centavos / 100).toFixed(2).replace('.', ',');
}
