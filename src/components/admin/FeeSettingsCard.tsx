import { useState } from 'react';
import { programs } from '@/constants/programsData';
import ProgramIcon from '@/components/icons/ProgramIcons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/services/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Settings, Save, Loader2, IndianRupee, Edit2, X } from 'lucide-react';
import { toast } from '@/hooks/useToast';
import { mapSupabaseErrorToFriendly } from '@/utils/errorHandling';

const PROGRAMS = programs.map(({ title, slug }) => ({ value: title, slug }));

type ProgramFees = Record<string, number>;

export function useProgramFees() {
  return useQuery({
    queryKey: ['academy-settings', 'program_fees'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('academy_settings')
        .select('key, value')
        .like('key', 'program_fee_%');
      if (error) throw error;

      const fees: ProgramFees = {};
      (data || []).forEach((row) => {
        const program = row.key.replace('program_fee_', '');
        const amount = Number(row.value);
        if (row.value?.trim() && Number.isFinite(amount) && amount >= 0)
          fees[program] = amount;
      });
      return fees;
    },
  });
}

export default function FeeSettingsCard() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feeValues, setFeeValues] = useState<Record<string, string>>({});

  const getFriendlySupabaseMessage = (error: unknown, fallback: string) => {
    const friendly = mapSupabaseErrorToFriendly(error);
    if (friendly?.message) return friendly.message;
    if (error instanceof Error && error.message) return error.message;
    return fallback;
  };

  // Fetch global default fee
  const defaults = useQuery({
    queryKey: ['academy-settings', 'default_monthly_fee'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('academy_settings')
        .select('*')
        .eq('key', 'default_monthly_fee')
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  // Fetch per-program fees
  const rates = useProgramFees();
  const programFees = rates.data;
  const globalFee = Number(defaults.data?.value || 2000);
  const startEditing = () => {
    setFeeValues(
      Object.fromEntries(
        PROGRAMS.map(({ value }) => [
          value,
          String(programFees?.[value] ?? globalFee),
        ])
      )
    );
    setEditing(true);
  };
  const invalid = PROGRAMS.some(({ value }) => {
    const amount = Number(feeValues[value]);
    return (
      !feeValues[value]?.trim() ||
      !Number.isSafeInteger(amount) ||
      amount < 0 ||
      amount > 2147483647
    );
  });

  const handleSave = async () => {
    if (invalid || saving) return;
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const upserts = PROGRAMS.map((p) => ({
        key: `program_fee_${p.value}`,
        value: String(Number(feeValues[p.value])),
        updated_at: now,
      }));

      const { error } = await supabase
        .from('academy_settings')
        .upsert(upserts, { onConflict: 'key' });
      if (error) throw error;

      queryClient.invalidateQueries({ queryKey: ['academy-settings'] });
      toast({
        title: 'Program fees updated',
        description: 'All program fees have been saved.',
      });
      setEditing(false);
    } catch (err) {
      toast({
        title: 'Error',
        description: getFriendlySupabaseMessage(
          err,
          'Failed to save program fees'
        ),
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  if (!editing && (defaults.isError || rates.isError))
    return (
      <div
        className="admin-panel flex flex-wrap items-center justify-between gap-3 p-5 text-sm"
        role="alert"
      >
        Couldn’t load program fees.
        <Button
          variant="outline"
          onClick={() => {
            void defaults.refetch();
            void rates.refetch();
          }}
        >
          Try again
        </Button>
      </div>
    );
  if (defaults.isPending || rates.isPending)
    return (
      <p className="admin-panel p-5 text-sm" role="status">
        Loading program fees…
      </p>
    );
  if (!editing) {
    return (
      <Card className="border-border/50">
        <CardContent className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Settings className="w-4 h-4 text-primary" />
              </div>
              <div>
                <p className="font-semibold text-sm text-foreground">
                  Program Fee Settings
                </p>
                <p className="text-xs text-muted-foreground">
                  Set different fees for each program
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={startEditing}
              className="gap-1.5"
            >
              <Edit2 className="w-3.5 h-3.5" />
              Edit Fees
            </Button>
          </div>
          <div className="grid gap-2 [grid-template-columns:repeat(auto-fit,minmax(min(100%,11rem),1fr))]">
            {PROGRAMS.map((p) => {
              const fee = programFees?.[p.value] ?? globalFee;
              return (
                <div
                  key={p.value}
                  className="flex items-center gap-2 p-2.5 rounded-lg bg-muted/50 border border-border/40"
                >
                  <ProgramIcon
                    slug={p.slug}
                    className="size-8 shrink-0 text-primary"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-muted-foreground truncate">
                      {p.value}
                    </p>
                    <p className="text-sm font-bold text-foreground">
                      ₹{fee.toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-primary/30 shadow-md">
      <CardContent className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <IndianRupee className="w-4 h-4 text-primary" />
            </div>
            <div>
              <p className="font-semibold text-sm text-foreground">
                Edit Program Fees
              </p>
              <p className="text-xs text-muted-foreground">
                Set monthly fee for each program
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              aria-label="Cancel fee editing"
              size="sm"
              onClick={() => setEditing(false)}
              disabled={saving}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {PROGRAMS.map((p) => (
            <div
              key={p.value}
              className="flex items-center gap-2 p-2 rounded-lg border border-border/50 bg-background"
            >
              <ProgramIcon
                slug={p.slug}
                className="size-8 shrink-0 text-primary"
              />
              <div className="flex-1 min-w-0">
                <label
                  htmlFor={p.slug}
                  className="text-xs font-medium text-muted-foreground"
                >
                  {p.value}
                </label>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className="text-xs text-muted-foreground">₹</span>
                  <Input
                    id={p.slug}
                    type="number"
                    disabled={saving}
                    step={1}
                    max={2147483647}
                    min={0}
                    value={feeValues[p.value] ?? ''}
                    onChange={(e) => {
                      const value = e.currentTarget.value;
                      setFeeValues((prev) => ({ ...prev, [p.value]: value }));
                    }}
                    className="h-11 text-sm"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {invalid && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            Enter a whole amount from 0 to 2,147,483,647 for each program.
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2 mt-4 pt-3 border-t border-border/50">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setEditing(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={handleSave}
            disabled={saving || invalid}
            className="gap-1.5"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Save All
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
