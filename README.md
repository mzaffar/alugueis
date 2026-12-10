# Aluguéis

App (Expo SDK 58 + expo-router + expo-sqlite) para substituir a planilha *Contas Casa.xlsx*. Dados 100% locais no aparelho.

## Rodar

```bash
npm install
npx expo start        # abre no Expo Go (SDK 58) ou emulador
npm test              # testes do domínio (rateio, dinheiro, competência)
npm run typecheck
```

Primeiro uso: aba **Mais → Carregar dados da planilha** (imóveis, contratos, IPTU 2026 e histórico de leituras Celesc jul/25–nov/26). CPF não foi importado.

## Fluxo mensal

1. **Energia**: lança o total da conta Celesc e as leituras de cada relógio. O rateio é calculado ao vivo (consumo do mês − mês anterior, proporcional por imóvel; soma fecha exatamente com o total).
2. **Mês**: "Gerar cobranças do mês" cria uma cobrança por contrato ativo:
   - aluguel = valor atual do contrato
   - energia = rateio da conta do **mês anterior** (mesma lógica da planilha: cobrança de dezembro usa a conta de novembro)
   - água = copia o valor do mês anterior (ajuste quando chegar a conta da Casan)
   - IPTU / lixo = anual ÷ 12, se o contrato repassa
   Rodar de novo atualiza a energia das cobranças não pagas e cria as que faltam.
3. Marcar como pago. Atrasos e meses de reajuste aparecem destacados.

## Estrutura

```
src/app/            rotas (expo-router)
  (tabs)/           Mês, Energia, Imóveis, Mais
  energia/[competencia].tsx, imovel/[id].tsx, contrato/[id].tsx, cobranca/[id].tsx
src/db/schema.ts    migrações (PRAGMA user_version) — sempre adicionar, nunca editar
src/db/repo.ts      queries
src/domain/         regras puras (rateio, dinheiro em centavos, competência YYYY-MM)
src/seed/planilha.ts dados importados da planilha
```

Modelo: `imoveis` 1–N `medidores` 1–N `leituras`; `imoveis` 1–N `contratos` 1–N `cobrancas`; `imoveis` 1–N `iptus` (por ano); `contas_energia` por competência.

## Backup

Mais → Exportar backup gera um JSON com todas as tabelas e abre o compartilhamento (Drive, WhatsApp...). Restaurar substitui tudo.

## Fora do MVP (próximos passos)

- Controle do empréstimo (aba "Emprestimo" da planilha)
- Histórico de reajustes (hoje só o valor atual fica no contrato)
- Gerar recibo/PDF e mandar por WhatsApp
- Sync na nuvem (o repo já isola o acesso ao banco em `src/db/repo.ts`)
