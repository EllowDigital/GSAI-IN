import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { GraduationCap, Award, Layers } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import DisciplinesManager from '@/components/admin/disciplines/DisciplinesManager';
import BeltSetupManager from '@/components/admin/progression/BeltSetupManager';
import DisciplineLevelsManager from '@/components/admin/progression/DisciplineLevelsManager';
import { useDisciplines } from '@/hooks/useDisciplines';
import { useBeltLevels } from '@/hooks/useBeltLevels';
import { useDisciplineLevels } from '@/hooks/useDisciplineLevels';

export default function Disciplines() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab');
  const { disciplines = [], isLoading: disciplinesLoading } = useDisciplines();
  const { data: belts = [], isLoading: beltsLoading } = useBeltLevels();
  const { data: levels = [], isLoading: levelsLoading } = useDisciplineLevels();
  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Disciplines"
        description="Set up training disciplines, belt ranks and skill levels."
      />
      <Tabs
        value={tab === 'belts' || tab === 'levels' ? tab : 'disciplines'}
        onValueChange={(tab) => setParams({ tab }, { replace: true })}
        className="space-y-4"
      >
        <TabsList className="admin-tabs" aria-label="Discipline settings">
          {[
            {
              id: 'disciplines',
              label: 'Disciplines',
              icon: GraduationCap,
              count: disciplinesLoading ? null : disciplines.length,
            },
            {
              id: 'belts',
              label: 'Belts',
              icon: Award,
              count: beltsLoading ? null : belts.length,
            },
            {
              id: 'levels',
              label: 'Levels',
              icon: Layers,
              count: levelsLoading ? null : levels.length,
            },
          ].map(({ id, label, icon: Icon, count }) => (
            <TabsTrigger key={id} value={id} className="gap-2">
              <Icon className="hidden h-4 w-4 sm:block" /> {label}
              {count !== null && (
                <span className="hidden rounded-md bg-muted px-1.5 text-xs tabular-nums sm:inline">
                  {count}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="disciplines">
          <DisciplinesManager />
        </TabsContent>
        <TabsContent value="belts">
          <BeltSetupManager />
        </TabsContent>
        <TabsContent value="levels">
          <DisciplineLevelsManager />
        </TabsContent>
      </Tabs>
    </div>
  );
}
