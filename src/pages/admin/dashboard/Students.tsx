import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import StudentManager from '@/components/admin/StudentManager';
import StudentPortalManager from '@/components/admin/StudentPortalManager';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Users, KeyRound } from 'lucide-react';

export default function Students() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'portal' ? 'portal' : 'students';
  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Students"
        description={
          tab === 'portal'
            ? 'Create student logins, reset passwords and manage portal access.'
            : 'Find a student, update their details or add a new record.'
        }
      />
      <Tabs
        value={tab}
        onValueChange={(value) =>
          setParams(value === 'portal' ? { tab: value } : {})
        }
        className="min-w-0 space-y-4"
      >
        <TabsList className="admin-tabs" aria-label="Student management">
          <TabsTrigger value="students">
            <Users className="h-4 w-4" /> Directory
          </TabsTrigger>
          <TabsTrigger value="portal">
            <KeyRound className="h-4 w-4" /> Portal accounts
          </TabsTrigger>
        </TabsList>
        <TabsContent value="students">
          <StudentManager />
        </TabsContent>
        <TabsContent value="portal">
          <StudentPortalManager />
        </TabsContent>
      </Tabs>
    </div>
  );
}
