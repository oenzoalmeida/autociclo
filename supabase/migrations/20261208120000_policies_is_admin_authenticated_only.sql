-- Restringe ao papel authenticated as 3 politicas SELECT que chamam is_admin().
-- Antes: TO public. Como is_admin() nao tem EXECUTE para anon (00011), uma consulta
-- anonima a essas tabelas falhava com "permission denied for function is_admin"
-- em vez de simplesmente nao retornar linhas. A expressao das politicas nao muda:
-- usuarios autenticados veem exatamente as mesmas linhas de antes, e anon continua
-- sem acesso (auth.uid() nulo). Sem alteracao de dados. Reversivel com
-- ALTER POLICY ... TO public.
alter policy "user_roles select own" on public.user_roles to authenticated;
alter policy "members select" on public.vehicle_members to authenticated;
alter policy "record items select" on public.maintenance_record_items to authenticated;
