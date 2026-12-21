import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import FeesManagerPanel from '@/components/admin/FeesManagerPanel';
import FeeSettingsCard from '@/components/admin/FeeSettingsCard';
import FeeHistoryLogPanel from '@/components/admin/FeeHistoryLogPanel';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BarChart3, IndianRupee, FileClock, Settings } from 'lucide-react';

const sections = [
  {
    value: 'records',
    label: 'Records',
    icon: IndianRupee,
    description: 'Record payments, check outstanding fees and send reminders.',
  },
  {
    value: 'stats',
    label: 'Stats',
    icon: BarChart3,
    description:
      'Track monthly payments, outstanding balances and collection trends.',
  },
  {
    value: 'history',
    label: 'History',
    icon: FileClock,
    description: 'Find past payments and export fee records.',
  },
  {
    value: 'settings',
    label: 'Settings',
    icon: Settings,
    description: 'Set monthly fees for each program.',
  },
];

export default function FeesManager() {
  const [params, setParams] = useSearchParams();
  const tab =
    sections.find((item) => item.value === params.get('tab')) ?? sections[0];
  const changeTab = (value: string) => {
    const next = new URLSearchParams(params);
    if (value === 'records') next.delete('tab');
    else next.set('tab', value);
    setParams(next);
  };
  return (
    <div className="admin-page">
      <AdminPageHeader title="Fees" description={tab.description} />
      <Tabs
        value={tab.value}
        onValueChange={changeTab}
        className="min-w-0 space-y-4"
      >
        <TabsList className="admin-tabs" aria-label="Fee management">
          {sections.map(({ value, label, icon: Icon }) => (
            <TabsTrigger key={value} value={value}>
              <Icon className="hidden h-4 w-4 sm:block" /> {label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="records">
          <FeesManagerPanel section="records" />
        </TabsContent>
        <TabsContent value="stats">
          <FeesManagerPanel section="stats" />
        </TabsContent>
        <TabsContent value="history">
          <FeeHistoryLogPanel />
        </TabsContent>
        <TabsContent value="settings">
          <section className="admin-panel">
            <div className="admin-panel-body">
              <FeeSettingsCard />
            </div>
          </section>
        </TabsContent>
      </Tabs>
    </div>
  );
}
