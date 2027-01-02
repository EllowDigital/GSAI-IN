import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import BatchManager from '@/components/admin/batches/BatchManager';

export default function Batches() {
  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Batches"
        description="Set academy batch timings for all programmes or one, by age group, and see how many students are in each."
      />
      <BatchManager />
    </div>
  );
}
