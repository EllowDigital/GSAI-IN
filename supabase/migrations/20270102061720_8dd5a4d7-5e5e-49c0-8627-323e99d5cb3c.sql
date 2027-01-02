ALTER TABLE public.announcement_delivery_logs
  DROP CONSTRAINT IF EXISTS announcement_delivery_logs_announcement_type_check;

ALTER TABLE public.announcement_delivery_logs
  ADD CONSTRAINT announcement_delivery_logs_announcement_type_check
  CHECK (announcement_type IN ('event', 'competition', 'batch'));