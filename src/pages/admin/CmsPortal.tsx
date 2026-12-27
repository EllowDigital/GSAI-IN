import { portalClient } from '@/services/supabase/portalClient';
import AdminArea from './AdminArea';

export default function CmsPortal() {
  return <AdminArea editorClient={portalClient('cms')} />;
}
