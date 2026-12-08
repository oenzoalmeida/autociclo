# Migrações rejeitadas pelo dono (decisão 08/12/2026, WhatsApp 09:40)

Estes arquivos ficam FORA de `supabase/migrations/` para que nenhum
`supabase db push` / pipeline os execute acidentalmente.

- `20261106232000_link_maintenance_expenses_owner_fk.sql`: NÃO aplicada.
  Recria `expenses.maintenance_record_id` com outro desenho de FK e
  conflitaria com o desenho já vivo (20261105120000, já aplicada).
- `20261106232100_backfill_unambiguous_maintenance_expenses.sql`: NUNCA
  executada. Toca dados históricos; o próprio arquivo se declara proposta
  para revisão. Execução depende de decisão futura do dono.

Os originais permanecem no histórico do Git (git mv preserva o rename).
Aplicação de qualquer um deles exige decisão explícita do dono do projeto.

Nota: o teste de regressão scripts/test_legacy_maintenance_reconciliation.sql
continua exercitando o backfill em banco efêmero de CI (path atualizado para
esta pasta), para que a lógica permaneça testada caso o dono decida aplicá-la
no futuro. Isso não altera o bloqueio de execução automática.
