import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import ProgressionBoard from '@/components/admin/progression/ProgressionBoard';
import BeltTestCalendar from '@/components/admin/BeltTestCalendar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Award, CalendarDays } from 'lucide-react';

export default function Progression() {
  const [params, setParams] = useSearchParams();
  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Student progression"
        description="Track assessments, record promotions and schedule belt exams."
      />
      <Tabs
        value={params.get('tab') === 'calendar' ? 'calendar' : 'progression'}
        onValueChange={(tab) => setParams({ tab }, { replace: true })}
        className="space-y-4"
      >
        <TabsList className="admin-tabs" aria-label="Student progression">
          <TabsTrigger value="progression" className="gap-2">
            <Award className="h-4 w-4" /> Assessments
          </TabsTrigger>
          <TabsTrigger value="calendar" className="gap-2">
            <CalendarDays className="h-4 w-4" /> Belt exams
          </TabsTrigger>
        </TabsList>
        <TabsContent value="progression">
          <ProgressionBoard />
        </TabsContent>
        <TabsContent value="calendar">
          <BeltTestCalendar />
        </TabsContent>
      </Tabs>
    </div>
  );
}
