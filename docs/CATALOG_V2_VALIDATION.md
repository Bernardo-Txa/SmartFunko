# Validação do Catálogo V2

## Estado

- API, migração e laboratório estão desativados por feature flags.
- Nenhuma mudança foi aplicada ao Supabase de produção.
- O ambiente local atual não possui Docker/Postgres.
- A validação foi executada em uma branch Supabase temporária e isolada.

## Resultado da validação isolada

- Read model testado com 50.000 produtos sintéticos.
- Primeira página: `0,122 ms` no banco, usando índice.
- Cursor profundo real: `0,143 ms` no banco, usando índice.
- Busca textual: `11,227 ms`, usando o índice GIN.
- Filtro de pronta entrega + franquia: `0,396 ms`, usando índice.
- Atualizações de preço, tags e imagem sincronizaram imediatamente.
- Busca por tags especiais foi corrigida e validada.
- Inclusão no acervo raro removeu o item do catálogo comum; a remoção o restaurou.
- Leitura anônima funcionou e tentativa de escrita anônima foi bloqueada.
- Advisors não apontaram alerta de segurança no novo read model. Os avisos de desempenho foram somente índices ainda sem uso no ambiente recém-criado.

## Flags

```txt
ENABLE_STOREFRONT_V2_PREVIEW=true
ENABLE_CATALOG_V2=true
```

As flags só devem ser ligadas em ambiente isolado depois da migração.

## Checklist do banco isolado

1. Aplicar todas as migrações, incluindo `catalog_read_model_v2`.
2. Confirmar que o total do read model é igual ao total da view de compatibilidade.
3. Alterar nome, imagem, variante, modalidade e preço; confirmar sincronização imediata.
4. Inserir e remover um item do acervo raro; confirmar exclusão/inclusão no catálogo comum.
5. Executar advisors de segurança e desempenho.
6. Rodar `EXPLAIN (ANALYZE, BUFFERS)` para primeira página, busca e filtros.

## Metas para aprovação

- Primeira página p95 do banco abaixo de 50 ms.
- Busca p95 do banco abaixo de 100 ms.
- Nenhum `Seq Scan` do read model em listagens comuns.
- Zero divergência entre fonte e read model após operações CRUD.
- RLS permite somente leitura pública.

## Teste HTTP

Com k6 instalado:

```bash
BASE_URL=https://preview.example.com k6 run web/load/catalog-v2.k6.js
```

O cenário sobe gradualmente até 100 requisições por segundo e exige:

- mais de 99,5% das verificações aprovadas;
- menos de 0,5% de falhas HTTP;
- p95 abaixo de 800 ms;
- p99 abaixo de 1,5 s.
