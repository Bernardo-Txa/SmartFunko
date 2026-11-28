# Reestruturação pós-Black — Storefront V2

## Objetivo

Evoluir a Smart Funkos para uma loja capaz de sustentar picos de campanha, dezenas de milhares de produtos e uma navegação comercial mais clara, sem interromper a operação atual.

A referência visual é a organização comercial da Moça do Pop: busca dominante, categorias e franquias fáceis de encontrar, cards objetivos, separação clara entre pronta-entrega, pré-venda e raros, além de prova de confiança. A identidade, os fluxos e o código continuarão próprios da Smart Funkos.

## Metas mensuráveis

- Catálogo preparado para 50 mil produtos e paginação sempre no banco.
- Pico inicial de 100 requisições por segundo na vitrine sem aumentar consultas ao banco na mesma proporção.
- p95 de TTFB abaixo de 800 ms para páginas cacheadas e abaixo de 1,5 s para buscas.
- Zero venda acima do estoque: reserva e baixa continuam transacionais.
- LCP abaixo de 2,5 s no mobile em conexão 4G simulada.
- Deploy com canário, rollback simples e teste de carga antes de cada grande campanha.

## Princípios

1. A vitrine pode ser cacheada; preço e estoque são revalidados no checkout.
2. Navegação pública não consulta sessão nem banco sem necessidade.
3. Busca, filtros e paginação rodam no banco ou em um índice de busca, nunca carregando o catálogo inteiro na função.
4. Imagens ficam em storage/CDN próprio, com tamanhos e proporções padronizados.
5. A evolução entra por feature flag e branch isolada enquanto a Black estiver ativa.
6. Web e mobile compartilham tokens visuais e contratos de API, não componentes de interface.

## Arquitetura alvo

### Leitura pública

- CDN para páginas e respostas públicas estáveis.
- Data Cache/Runtime Cache para listas, filtros, categorias e franquias.
- Read model de catálogo com somente os campos necessários aos cards.
- Invalidação por tag ao editar produto, preço, imagem ou disponibilidade.
- Resposta degradável: cabeçalho e home continuam disponíveis se uma fonte secundária falhar.

### Busca e catálogo

- Paginação por cursor para listas grandes; `offset` somente em páginas administrativas pequenas.
- Índices para status, fornecedor, categoria, franquia, data e preço.
- `pg_trgm`/full-text para busca inicial; migrar para serviço dedicado apenas quando métricas justificarem.
- Facetas pré-calculadas e cacheadas, evitando varrer 30 mil linhas para montar filtros.

### Escrita e checkout

- Transações curtas com lock por item e ordem estável de aquisição.
- Idempotência em criação de pedido, pagamento e webhook.
- Expiração de reservas em job agendado, não durante visita à vitrine.
- Fila apenas para tarefas assíncronas; sala de espera somente quando capacidade medida exigir.

### Observabilidade

- Painel com p50/p95/p99, erros por rota, cache hit, conexões e queries lentas.
- Alertas separados para vitrine, autenticação, checkout e webhook.
- Testes k6: navegação anônima, busca, login e reserva de estoque.

## Direção visual

- Mobile-first, seguindo a paleta já aprovada no aplicativo.
- Base escura azul-marinho, superfícies mais limpas e acentos ciano/amarelo usados com hierarquia.
- Busca como elemento principal do cabeçalho.
- Menu comercial curto: Novidades, Pronta-entrega, Pré-venda, Raros e Ofertas.
- Home modular: campanha, atalhos, destaques, pronta-entrega, pré-venda, raros e confiança.
- Cards com imagem maior, título legível, status, preço e CTA primário; menos chips decorativos.
- Densidade responsiva: 2 colunas no mobile, 3 no tablet e 4–5 no desktop.

## Plano de execução

### Fase 0 — proteção da Black (concluída)

- Cache da pronta-entrega, modo exclusivo, build resiliente e redução das consultas públicas.

### Fase 1 — fundação e medição

- Branch isolada, feature flag, tokens V2 e página de laboratório.
- Baseline de banco, Vercel, bundle e Core Web Vitals.
- Cenários de teste de carga reproduzíveis.

### Fase 2 — catálogo escalável

- Read model, índices, cursor, facetas e busca.
- Contrato público V2 mantendo compatibilidade temporária com web e mobile.

### Fase 3 — design system e navegação

- Cabeçalho, busca, cards, badges, botões, skeletons, estados vazios e footer.
- Acessibilidade e revisão nas larguras 360, 390, 430, 768, 1024 e 1440 px.

### Fase 4 — home e jornadas comerciais

- Home V2, catálogo, detalhe, carrinho unificado e checkout.
- Pré-venda e pronta-entrega compartilham componentes, mantendo regras próprias de estoque.

### Fase 5 — rollout

- Preview interno, 5%, 25%, 50% e 100% do tráfego.
- Comparar conversão, busca sem resultado, abandono, erro e latência.

## Primeiro incremento desta branch

- Feature flag `ENABLE_STOREFRONT_V2_PREVIEW`.
- Laboratório visual em `/pos-black`, indisponível por padrão.
- Tokens V2 escopados, sem alterar a campanha atual.

## Baseline do catálogo — 28/11/2026

- 16,3 mil produtos e 16,3 mil variantes na base ativa.
- A leitura de 24 cards pela view atual levou aproximadamente 452 ms no plano medido.
- Consultas registradas para cards, categorias e franquias apresentaram médias entre aproximadamente 428 ms e 1,38 s.
- A view atual executa subconsultas correlacionadas para imagem, variante preferida e flags de modalidade.
- Uma agregação completa sob demanda não resolveu o problema: recalcular todas as variantes e produtos levou aproximadamente 2,24 s.

Decisão: adotar `catalog_product_cards_v2` como projeção persistida, sincronizada por triggers, com busca `tsvector`, índices parciais e paginação por cursor. A view existente permanece como compatibilidade e fonte de reconstrução. A API V2 e a tabela permanecem desativadas até validação da migração em ambiente isolado.

