-- MémoKit · migration 4 : creer_profil() n'est utile qu'à son déclencheur, on la retire de l'API.
-- (avis « anon_security_definer_function_executable » de l'analyseur Supabase)
revoke execute on function public.creer_profil() from public, anon, authenticated;
