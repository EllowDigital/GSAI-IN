import {
  createStudentAccount,
  type CreatedLogin,
} from '@/services/supabase/studentAccounts';
import { CreatedLoginDetails } from '@/components/admin/CreatedLoginDetails';
import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

import { toast } from '@/hooks/useToast';
import Spinner from '@/components/ui/spinner';
import { Info } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { mapSupabaseErrorToFriendly } from '@/utils/errorHandling';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student: {
    id: string;
    name: string;
    program: string;
  } | null;
};

export default function CreatePortalAccountDialog({
  open,
  onOpenChange,
  student,
}: Props) {
  const queryClient = useQueryClient();

  const [isPending, setIsPending] = useState(false);
  const [createdCreds, setCreatedCreds] = useState<CreatedLogin | null>(null);

  const handleCreate = async () => {
    if (!student || isPending) return;
    setIsPending(true);
    try {
      setCreatedCreds(await createStudentAccount({ student_id: student.id }));
      queryClient.invalidateQueries({ queryKey: ['portal-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['students-without-portal'] });
      queryClient.invalidateQueries({ queryKey: ['students-portal-status'] });
      toast.success('Portal account created!');
    } catch (err: any) {
      const friendlyError = mapSupabaseErrorToFriendly(err);
      toast.error(
        friendlyError?.message || err.message || 'Failed to create account'
      );
    } finally {
      setIsPending(false);
    }
  };

  const handleClose = (val: boolean) => {
    if (isPending) return;
    if (!val) {
      setCreatedCreds(null);
    }
    onOpenChange(val);
  };

  if (!student) return null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {createdCreds ? 'Student account created' : 'Create portal account'}
          </DialogTitle>
          <DialogDescription>
            {createdCreds
              ? 'The student can now sign in to the student portal.'
              : 'Create login details for ' +
                student.name +
                ' in ' +
                student.program +
                '.'}
          </DialogDescription>
        </DialogHeader>

        {createdCreds ? (
          <div className="space-y-4">
            <CreatedLoginDetails login={createdCreds} />
            <Button
              onClick={() => handleClose(false)}
              className="w-full min-h-11 rounded-xl"
            >
              Done
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-lg bg-muted/50 border border-border p-3 flex items-start gap-2">
              <Info className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground">
                The admission year determines the Student ID and temporary
                password. Registered contacts receive the 15-minute first-login
                PIN by email.
              </p>
            </div>

            <Button
              onClick={handleCreate}
              disabled={isPending}
              className="w-full"
            >
              {isPending ? <Spinner size={16} /> : 'Create Account'}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
