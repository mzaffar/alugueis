/**
 * Rateio da conta de energia entre imóveis com base nos relógios (medidores).
 * Consumo do imóvel = Σ leitura atual − Σ leitura anterior dos seus medidores.
 * Valor = total × consumo / consumo total, com ajuste de arredondamento
 * (maior resto) para que a soma bata exatamente com o total da conta.
 */
export type LeituraMedidor = {
  imovelId: number;
  medidorId: number;
  atual: number | null;
  anterior: number | null;
};

export type ItemRateio = {
  imovelId: number;
  consumo: number | null;
  percentual: number | null; // 0..100
  valor: number | null; // centavos
};

export type ResultadoRateio = {
  completo: boolean;
  consumoTotal: number;
  itens: ItemRateio[];
};

export function calcularRateio(totalCentavos: number | null, leituras: LeituraMedidor[]): ResultadoRateio {
  const porImovel = new Map<number, number | null>();
  for (const l of leituras) {
    const atual = porImovel.has(l.imovelId) ? porImovel.get(l.imovelId)! : 0;
    const delta = l.atual == null || l.anterior == null ? null : l.atual - l.anterior;
    porImovel.set(l.imovelId, atual == null || delta == null ? null : atual + delta);
  }

  const consumos = [...porImovel.entries()];
  const completo = totalCentavos != null && consumos.length > 0 && consumos.every(([, c]) => c != null && c >= 0);
  const consumoTotal = consumos.reduce((s, [, c]) => s + (c ?? 0), 0);

  if (!completo || consumoTotal <= 0) {
    return {
      completo: false,
      consumoTotal,
      itens: consumos.map(([imovelId, consumo]) => ({
        imovelId,
        consumo,
        percentual: consumo != null && consumoTotal > 0 ? (consumo * 100) / consumoTotal : null,
        valor: null,
      })),
    };
  }

  const brutos = consumos.map(([imovelId, consumo]) => {
    const exato = (totalCentavos! * consumo!) / consumoTotal;
    return { imovelId, consumo: consumo!, exato, valor: Math.floor(exato) };
  });
  let sobra = totalCentavos! - brutos.reduce((s, b) => s + b.valor, 0);
  [...brutos]
    .sort((a, b) => (b.exato - b.valor) - (a.exato - a.valor))
    .forEach((b) => {
      if (sobra > 0) {
        b.valor += 1;
        sobra -= 1;
      }
    });

  return {
    completo: true,
    consumoTotal,
    itens: brutos.map((b) => ({
      imovelId: b.imovelId,
      consumo: b.consumo,
      percentual: (b.consumo * 100) / consumoTotal,
      valor: b.valor,
    })),
  };
}
