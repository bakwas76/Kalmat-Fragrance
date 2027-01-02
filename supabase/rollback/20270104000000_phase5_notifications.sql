-- Undoes Phase 5. The notification log and edited settings are lost.
begin;
drop table if exists public.notification_logs, public.store_settings, public.notification_settings;
commit;
