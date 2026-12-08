-- Auditoria v4 (AutoCiclo, Advisor): is_admin() é SECURITY DEFINER e estava
-- executável por PUBLIC/anon ("Public Can Execute SECURITY DEFINER Function").
-- A função só faz sentido com usuário autenticado (lê auth.uid()); para anon
-- sempre retorna falso, então nada muda para quem não está logado. As RLS
-- policies que a chamam rodam como o usuário autenticado e continuam valendo.
-- Mesma convenção das demais funções do schema: sem execução pública.
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
