-- MémoKit · migration 3 : compartiment des PDF et purge planifiée
-- Ces objets n'existent que sur Supabase : chaque bloc vérifie d'abord leur présence.

-- Compartiment privé « documents » (cahier de conception, section 5 : fichiers PDF).
-- Aucune politique de lecture : seul le serveur (clé de service) crée les liens signés.
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'storage' and table_name = 'buckets') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('documents', 'documents', false, 5242880, array['application/pdf']) -- RG-10 : PDF, 5 Mo
    on conflict (id) do nothing;
  end if;
end;
$$;

-- RG-17 : purge hebdomadaire des tentatives de connexion de plus de 30 jours (dimanche 3 h, heure de Lomé = UTC).
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule(
      'purge_tentatives_connexion',
      '0 3 * * 0',
      $job$delete from public.tentatives_connexion where tentee_le < now() - interval '30 days'$job$
    );
  end if;
end;
$$;
