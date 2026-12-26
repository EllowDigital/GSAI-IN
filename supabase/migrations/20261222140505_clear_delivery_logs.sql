-- Match the portal + date filters used by the push delivery history panel.
-- Announcement history already has a matching (announcement_type, created_at) index.
CREATE INDEX IF NOT EXISTS idx_push_delivery_logs_scope_created_at
  ON public.push_notification_delivery_logs (portal_scope, created_at DESC);

-- Only the three delivery histories are eligible. In particular, fee records,
-- audit history, subscriptions and message deduplication state must survive.
CREATE OR REPLACE FUNCTION public.clear_delivery_logs(p_scope text)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  removed bigint;
BEGIN
  IF auth.uid() IS NULL OR public.has_role('admin'::text) IS NOT TRUE THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = '42501';
  END IF;

  IF p_scope = 'push' THEN
    DELETE FROM public.push_notification_delivery_logs WHERE true;
  ELSIF p_scope IN ('event', 'competition') THEN
    DELETE FROM public.announcement_delivery_logs
    WHERE announcement_type = p_scope;
  ELSE
    RAISE EXCEPTION 'Unknown delivery log scope' USING ERRCODE = '22023';
  END IF;

  GET DIAGNOSTICS removed = ROW_COUNT;
  RETURN removed;
END;
$$;

REVOKE ALL ON FUNCTION public.clear_delivery_logs(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.clear_delivery_logs(text) TO authenticated;
