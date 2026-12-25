import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import FeeSettingsCard from '@/components/admin/FeeSettingsCard';

export default function Settings() {
  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Settings"
        description="Manage the academy's program fee settings."
      />
      <FeeSettingsCard />
    </div>
  );
}
