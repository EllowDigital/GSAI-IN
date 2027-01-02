import { dateInputValue, isCalendarDate } from '@/utils/adminDates';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogHeader,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { supabase } from '@/services/supabase/client';
import { toast } from '@/components/ui/sonner';
import StudentAvatarUploader from './StudentAvatarUploader';
import { safeAsync, formatErrorForDisplay } from '@/utils/errorHandling';
import {
  sanitizeText,
  validateAadharNumber,
  validatePhoneNumber,
} from '@/utils/inputValidation';
import { useBeltLevels } from '@/hooks/useBeltLevels';
import { useDisciplines } from '@/hooks/useDisciplines';
import { X } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import {
  academyBatchSummary,
  ageLabel,
  batchChoices,
  batchLabels,
  batchTime,
  batchesForProgram,
  isBatch,
  programTimings,
} from '@/utils/batchTimings';
import { sendBatchEmail } from '@/services/supabase/batchEmail';
import { useAcademyBatches } from '@/hooks/useAcademyBatches';

// One programme's timing: a website batch, an academy batch ('ab:<id>') or
// nothing, plus an optional typed timing that overrides the choice.
type Assignment = { choice: string; custom: string };
const noAssignment: Assignment = { choice: 'unassigned', custom: '' };

const StudentSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  aadhar_number: z.string().length(12, 'Aadhar Number must be 12 digits'),
  program: z.string().min(2, 'Primary program is required'),
  join_date: z.string().refine(isCalendarDate, 'Choose a valid join date.'),
  parent_name: z.string().min(2, 'Parent Name is required'),
  parent_contact: z.string().regex(/^\d{10}$/, 'Contact must be 10 digits'),
  profile_image_url: z.string().nullable(),
  default_monthly_fee: z.number().min(0, 'Fee must be non-negative'),
  discount_percent: z.number().min(0).max(100, 'Discount must be 0-100'),
});

export type StudentFormValues = z.infer<typeof StudentSchema>;

interface StudentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student?: any;
}

export default function StudentModal({
  open,
  onOpenChange,
  student,
}: StudentModalProps) {
  const { getWhiteBeltId } = useBeltLevels();
  const { disciplineOptions } = useDisciplines();
  const initKeyRef = useRef('');
  const studentResetKey = student?.id || 'new';

  const [localAdditionalPrograms, setLocalAdditionalPrograms] = useState<
    string[]
  >([]);
  const [removedAdditionalPrograms, setRemovedAdditionalPrograms] = useState<
    string[]
  >([]);
  const queryClient = useQueryClient();

  // Batch per programme: the admin's unsaved choices sit over the saved ones.
  const [batchEdits, setBatchEdits] = useState<Record<string, Assignment>>({});
  const { data: academyBatches = [] } = useAcademyBatches();
  const [notifyFamily, setNotifyFamily] = useState(true);
  const {
    data: savedBatches,
    isError: batchesFailed,
    refetch: retryBatches,
  } = useQuery({
    queryKey: ['student-programs', student?.id, 'batches'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('student_programs')
        .select('program_name, batch, academy_batch_id, custom_timing')
        .eq('student_id', student.id);
      if (error) throw error;
      const saved: Record<string, Assignment> = {};
      for (const row of data ?? [])
        saved[row.program_name.trim().toLowerCase()] = {
          choice: row.academy_batch_id
            ? 'ab:' + row.academy_batch_id
            : isBatch(row.batch)
              ? row.batch
              : 'unassigned',
          custom: row.custom_timing ?? '',
        };
      return saved;
    },
    enabled: open && !!student?.id,
  });
  const batchFor = (programName: string): Assignment => {
    const key = programName.trim().toLowerCase();
    return batchEdits[key] ?? savedBatches?.[key] ?? noAssignment;
  };
  const editBatch = (programName: string, change: Partial<Assignment>) =>
    setBatchEdits((prev) => ({
      ...prev,
      [programName.trim().toLowerCase()]: {
        ...batchFor(programName),
        ...change,
      },
    }));

  // DB-driven program options
  const programOptions = disciplineOptions.map((d) => ({
    value: d.value,
    label: d.value,
  }));

  const { data: globalFee } = useQuery({
    queryKey: ['academy-settings', 'default_monthly_fee'],
    queryFn: async () => {
      const { data } = await supabase
        .from('academy_settings')
        .select('value')
        .eq('key', 'default_monthly_fee')
        .maybeSingle();
      return data?.value ? Number(data.value) : 2000;
    },
    enabled: open && !student,
  });

  const form = useForm<StudentFormValues>({
    resolver: zodResolver(StudentSchema),
    defaultValues: {
      name: '',
      aadhar_number: '',
      program: '',
      join_date: dateInputValue(),
      parent_name: '',
      parent_contact: '',
      profile_image_url: null,
      default_monthly_fee: 2000,
      discount_percent: 0,
    },
  });

  useEffect(() => {
    const initKey = `${open ? '1' : '0'}|${studentResetKey}|${globalFee ?? ''}`;

    if (!open) {
      initKeyRef.current = '';
      return;
    }

    if (initKeyRef.current === initKey) {
      return;
    }

    if (student) {
      const normalizedPrograms = (student.program || '')
        .split(',')
        .map((programName: string) => sanitizeText(programName.trim()))
        .filter(Boolean);
      const primaryProgram = normalizedPrograms[0] || '';

      form.reset({
        name: student.name || '',
        aadhar_number: student.aadhar_number || '',
        program: primaryProgram,
        join_date: student.join_date ? student.join_date.slice(0, 10) : '',
        parent_name: student.parent_name || '',
        parent_contact: student.parent_contact || '',
        profile_image_url: student.profile_image_url || null,
        default_monthly_fee: student.default_monthly_fee ?? 2000,
        discount_percent: student.discount_percent ?? 0,
      });
    } else {
      form.reset({
        name: '',
        aadhar_number: '',
        program: '',
        join_date: dateInputValue(),
        parent_name: '',
        parent_contact: '',
        profile_image_url: null,
        default_monthly_fee: globalFee ?? 2000,
        discount_percent: 0,
      });
    }

    initKeyRef.current = initKey;
  }, [student, studentResetKey, form, globalFee, open]);

  const handleAvatarUpload = (url: string) =>
    form.setValue('profile_image_url', url);

  const currentPrimary = useWatch({ control: form.control, name: 'program' });
  const initialAdditionalPrograms = useMemo(() => {
    if (!student) return [] as string[];
    const primary = sanitizeText((currentPrimary || '').trim()).toLowerCase();

    const seen = new Set<string>();
    return (student.program || '')
      .split(',')
      .map((programName: string) => sanitizeText(programName.trim()))
      .filter(Boolean)
      .filter((programName: string) => {
        const key = programName.toLowerCase();
        if (key === primary) return false;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }, [student, currentPrimary]);

  const additionalPrograms = useMemo(() => {
    const primary = sanitizeText((currentPrimary || '').trim()).toLowerCase();
    const removedSet = new Set(
      removedAdditionalPrograms.map((programName) => programName.toLowerCase())
    );
    const seen = new Set<string>();
    const merged = [...initialAdditionalPrograms, ...localAdditionalPrograms]
      .map((programName) => sanitizeText((programName || '').trim()))
      .filter(Boolean)
      .filter((programName) => {
        const key = programName.toLowerCase();
        if (key === primary) return false;
        if (removedSet.has(key)) return false;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });

    return merged;
  }, [
    currentPrimary,
    initialAdditionalPrograms,
    localAdditionalPrograms,
    removedAdditionalPrograms,
  ]);

  const enrolledProgramNames = [currentPrimary, ...additionalPrograms].filter(
    Boolean
  );

  const availableToAdd = useMemo(() => {
    const enrolledSet = new Set(
      enrolledProgramNames.map((programName) => programName.toLowerCase())
    );
    return programOptions.filter(
      (programOption) => !enrolledSet.has(programOption.value.toLowerCase())
    );
  }, [enrolledProgramNames, programOptions]);

  const handleSelectAdditionalProgram = (programName: string) => {
    const normalized = sanitizeText((programName || '').trim());
    if (!normalized) return;

    setRemovedAdditionalPrograms((prev) =>
      prev.filter(
        (existingProgram) =>
          existingProgram.toLowerCase() !== normalized.toLowerCase()
      )
    );

    setLocalAdditionalPrograms((prev) => {
      const exists = prev.some(
        (existingProgram) =>
          existingProgram.toLowerCase() === normalized.toLowerCase()
      );
      return exists ? prev : [...prev, normalized];
    });
  };

  const handleRemoveAdditionalProgram = (programName: string) => {
    setLocalAdditionalPrograms((prev) =>
      prev.filter((p) => p.toLowerCase() !== programName.toLowerCase())
    );
    setRemovedAdditionalPrograms((prev) => {
      const exists = prev.some(
        (existingProgram) =>
          existingProgram.toLowerCase() === programName.toLowerCase()
      );
      return exists ? prev : [...prev, programName];
    });
  };

  const dedupeProgramsCaseInsensitive = (programNames: string[]) => {
    const programMap = new Map<string, string>();
    programNames
      .map((programName) => sanitizeText((programName || '').trim()))
      .filter(Boolean)
      .forEach((programName) => {
        const key = programName.toLowerCase();
        if (!programMap.has(key)) {
          programMap.set(key, programName);
        }
      });

    return Array.from(programMap.values());
  };

  const normalizeProgramKey = (programName?: string | null) =>
    (programName || '').trim().toLowerCase();

  const syncStudentPrograms = async ({
    studentId,
    primaryProgram,
    joinDate,
    additionalProgramNames,
    batches,
  }: {
    studentId: string;
    primaryProgram: string;
    joinDate: string;
    additionalProgramNames: string[];
    batches: Record<string, Assignment> | null;
  }) => {
    const normalizedJoinDate = joinDate;
    const desiredPrograms = dedupeProgramsCaseInsensitive([
      primaryProgram,
      ...additionalProgramNames,
    ]);

    if (
      !desiredPrograms.some(
        (programName) =>
          programName.toLowerCase() === primaryProgram.toLowerCase()
      )
    ) {
      desiredPrograms.unshift(primaryProgram);
    }

    const { data: existingRows, error: existingRowsError } = await supabase
      .from('student_programs')
      .select('program_name, joined_at')
      .eq('student_id', studentId);

    if (existingRowsError) throw existingRowsError;

    const existingProgramByKey = new Map<string, string>();
    (existingRows || []).forEach((row) => {
      const rawProgram = (row.program_name || '').toString().trim();
      const key = normalizeProgramKey(rawProgram);
      if (!key || existingProgramByKey.has(key)) return;
      existingProgramByKey.set(key, rawProgram);
    });

    // Preserve existing DB casing for case-insensitive matches to avoid
    // creating duplicate rows on case-sensitive conflict keys.
    const canonicalDesiredPrograms = dedupeProgramsCaseInsensitive(
      desiredPrograms.map((programName) => {
        const key = normalizeProgramKey(programName);
        return existingProgramByKey.get(key) || programName;
      })
    );

    const joinedAtByProgramKey = new Map<string, string>();
    (existingRows || []).forEach((row) => {
      const key = normalizeProgramKey(row.program_name);
      if (!key || joinedAtByProgramKey.has(key)) return;
      joinedAtByProgramKey.set(
        key,
        dateInputValue(row.joined_at || normalizedJoinDate) ||
          normalizedJoinDate
      );
    });

    const rowsToUpsert = canonicalDesiredPrograms.map((programName) => {
      const key = normalizeProgramKey(programName);
      return {
        student_id: studentId,
        program_name: programName,
        joined_at: joinedAtByProgramKey.get(key) || normalizedJoinDate,
        is_primary: key === normalizeProgramKey(primaryProgram),
        // Without the saved batches, leave the stored ones untouched.
        ...(batches
          ? (() => {
              const { choice, custom } = batches[key] ?? noAssignment;
              return {
                batch: isBatch(choice) ? choice : 'unassigned',
                academy_batch_id: choice.startsWith('ab:')
                  ? choice.slice(3)
                  : null,
                custom_timing: custom.trim() || null,
              };
            })()
          : {}),
      };
    });

    const { error: upsertProgramsError } = await supabase
      .from('student_programs')
      .upsert(rowsToUpsert, { onConflict: 'student_id,program_name' });

    if (upsertProgramsError) throw upsertProgramsError;

    const desiredKeys = new Set(
      canonicalDesiredPrograms.map((programName) =>
        normalizeProgramKey(programName)
      )
    );

    const programsToDelete = (existingRows || [])
      .map((row) => (row.program_name || '').toString())
      .filter(Boolean)
      .filter(
        (programName) => !desiredKeys.has(normalizeProgramKey(programName))
      );

    if (programsToDelete.length > 0) {
      const { error: deleteRemovedError } = await supabase
        .from('student_programs')
        .delete()
        .eq('student_id', studentId)
        .in('program_name', programsToDelete);

      if (deleteRemovedError) throw deleteRemovedError;
    }

    const { data: finalRows, error: finalRowsError } = await supabase
      .from('student_programs')
      .select('id, program_name, is_primary')
      .eq('student_id', studentId)
      .order('program_name', { ascending: true });

    if (finalRowsError) throw finalRowsError;

    const primaryRow = (finalRows || []).find(
      (row) =>
        sanitizeText((row.program_name || '').trim()).toLowerCase() ===
        sanitizeText(primaryProgram).toLowerCase()
    );

    if (primaryRow) {
      const { error: normalizePrimaryError } = await supabase
        .from('student_programs')
        .update({ is_primary: false })
        .eq('student_id', studentId)
        .neq('id', primaryRow.id);
      if (normalizePrimaryError) throw normalizePrimaryError;

      const { error: ensurePrimaryError } = await supabase
        .from('student_programs')
        .update({ is_primary: true })
        .eq('id', primaryRow.id);
      if (ensurePrimaryError) throw ensurePrimaryError;
    }

    const finalPrograms = (finalRows || [])
      .slice()
      .sort((a, b) => Number(b.is_primary) - Number(a.is_primary))
      .map((row) => row.program_name);

    const finalSet = new Set(
      finalPrograms.map((programName) =>
        sanitizeText((programName || '').trim()).toLowerCase()
      )
    );
    const missingPrograms = desiredPrograms.filter(
      (programName) => !finalSet.has(normalizeProgramKey(programName))
    );
    if (missingPrograms.length > 0) {
      throw new Error(
        `Program sync incomplete. Missing: ${missingPrograms.join(', ')}`
      );
    }

    return finalPrograms;
  };

  const onSubmit = async (values: StudentFormValues) => {
    const sanitizedValues = {
      name: sanitizeText(values.name?.trim() || ''),
      aadhar_number: values.aadhar_number?.trim() || '',
      program: sanitizeText(values.program?.trim() || ''),
      join_date: values.join_date?.trim() || '',
      parent_name: sanitizeText(values.parent_name?.trim() || ''),
      parent_contact: values.parent_contact?.trim() || '',
      profile_image_url: values.profile_image_url,
    };

    const missingFields = Object.entries(sanitizedValues)
      .filter(([key, value]) => key !== 'profile_image_url' && !value)
      .map(([field]) => field.replace('_', ' '));
    if (missingFields.length > 0) {
      toast.error(`Please fill: ${missingFields.join(', ')}`);
      return;
    }

    const aadharValidation = validateAadharNumber(
      sanitizedValues.aadhar_number
    );
    if (!aadharValidation.isValid) {
      toast.error('Aadhar must be exactly 12 digits.');
      return;
    }

    const phoneValidation = validatePhoneNumber(sanitizedValues.parent_contact);
    if (!phoneValidation.isValid) {
      toast.error('Contact must be 10 digits starting with 6-9.');
      return;
    }

    const { data: result, error } = await safeAsync(async () => {
      const stagedAdditionalPrograms = dedupeProgramsCaseInsensitive(
        additionalPrograms
          .map((programName) => sanitizeText((programName || '').trim()))
          .filter(
            (programName) =>
              Boolean(programName) &&
              programName.toLowerCase() !==
                sanitizedValues.program.toLowerCase()
          )
      );

      const batches: Record<string, Assignment> = {};
      for (const programName of [
        sanitizedValues.program,
        ...stagedAdditionalPrograms,
      ])
        batches[programName.toLowerCase()] = batchFor(programName);

      if (!student) {
        const { data: existing } = await supabase
          .from('students')
          .select('id, name')
          .eq('aadhar_number', aadharValidation.sanitized)
          .maybeSingle();
        if (existing)
          throw new Error(`Student already exists: ${existing.name}`);
      }

      const payload = {
        name: sanitizedValues.name,
        aadhar_number: aadharValidation.sanitized,
        program: sanitizedValues.program, // Will be updated below with all programs
        join_date: sanitizedValues.join_date,
        parent_name: sanitizedValues.parent_name,
        parent_contact: phoneValidation.sanitized,
        profile_image_url: sanitizedValues.profile_image_url || null,
        default_monthly_fee: values.default_monthly_fee,
        discount_percent: values.discount_percent,
      };

      if (student) {
        const allProgramNames = await syncStudentPrograms({
          studentId: student.id,
          primaryProgram: sanitizedValues.program,
          joinDate: sanitizedValues.join_date,
          additionalProgramNames: stagedAdditionalPrograms,
          batches: !student || savedBatches ? batches : null,
        });

        payload.program = allProgramNames.join(', ');

        const { data, error } = await supabase
          .from('students')
          .update(payload)
          .eq('id', student.id)
          .select()
          .single();
        if (error) throw error;

        return data;
      } else {
        const { data, error } = await supabase
          .from('students')
          .insert([payload])
          .select()
          .single();
        if (error) throw error;

        const allProgramNames = await syncStudentPrograms({
          studentId: data.id,
          primaryProgram: sanitizedValues.program,
          joinDate: sanitizedValues.join_date,
          additionalProgramNames: stagedAdditionalPrograms,
          batches: !student || savedBatches ? batches : null,
        });

        const { error: programSyncError } = await supabase
          .from('students')
          .update({ program: allProgramNames.join(', ') })
          .eq('id', data.id);
        if (programSyncError) throw programSyncError;

        // Assign white belt
        const whiteBeltId = getWhiteBeltId(data.program);
        if (data && whiteBeltId) {
          await supabase
            .from('student_progress')
            .insert({
              student_id: data.id,
              belt_level_id: whiteBeltId,
              status: 'needs_work',
            })
            .then(({ error }) => {
              if (error)
                console.warn(
                  'Could not auto-assign white belt:',
                  error.message
                );
            });
        }

        return data;
      }
    }, 'Student Form Submission');

    if (error) {
      toast.error(formatErrorForDisplay(error));
    } else {
      toast.success(
        `Student ${student ? 'updated' : 'created'}: ${result?.name}`
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['all-student-programs'] }),
        queryClient.invalidateQueries({ queryKey: ['student-programs-all'] }),
        queryClient.invalidateQueries({ queryKey: ['student-programs'] }),
        queryClient.invalidateQueries({ queryKey: ['students'] }),
        queryClient.invalidateQueries({ queryKey: ['students-portal-status'] }),
        queryClient.invalidateQueries({ queryKey: ['portal-accounts'] }),
        queryClient.invalidateQueries({ queryKey: ['fees'] }),
      ]);

      await Promise.all([
        queryClient.refetchQueries({
          queryKey: ['student-programs-all'],
          type: 'active',
        }),
        queryClient.refetchQueries({ queryKey: ['students'], type: 'active' }),
      ]);
      // Tell the family only when a batch was set or changed in this save.
      const batchChanged = enrolledProgramNames.some((programName) => {
        const key = programName.trim().toLowerCase();
        const next = batchFor(programName);
        const before = savedBatches?.[key] ?? noAssignment;
        return (
          (next.choice !== 'unassigned' || next.custom.trim() !== '') &&
          (next.choice !== before.choice ||
            next.custom.trim() !== before.custom.trim())
        );
      });
      if (notifyFamily && batchChanged && !batchesFailed && result?.id) {
        const outcome = await sendBatchEmail(result.id);
        if (outcome === 'sent')
          toast.success('Batch timings emailed to the family.');
        else if (outcome === 'no_email')
          toast.info('Batch saved. No family email address is on record.');
        else if (outcome === 'failed')
          toast.warning('Batch saved. The email could not be confirmed.');
      }
      handleOpenChange(false);
    }
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setLocalAdditionalPrograms([]);
      setRemovedAdditionalPrograms([]);
      setBatchEdits({});
    }
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-2xl gap-0 overflow-y-auto rounded-xl p-0">
        <DialogHeader className="border-b px-4 py-4 pr-12 text-left sm:px-6 sm:pr-12">
          <DialogTitle>{student ? 'Edit Student' : 'Add Student'}</DialogTitle>
          <DialogDescription>
            Provide enrollment details, guardian info, and training programs.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="grid min-w-0 grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2 [&>*]:min-w-0"
          >
            <div className="col-span-full px-4 pt-4 sm:px-6">
              <StudentAvatarUploader
                url={useWatch({
                  control: form.control,
                  name: 'profile_image_url',
                  defaultValue: form.getValues('profile_image_url'),
                })}
                onUploaded={handleAvatarUpload}
              />
            </div>
            <div className="col-span-full grid grid-cols-1 gap-4 px-4 sm:grid-cols-2 sm:px-6 [&>*]:min-w-0">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Student Name" {...field} required />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="aadhar_number"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Aadhar Number</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="12 digits"
                        inputMode="numeric"
                        maxLength={12}
                        {...field}
                        required
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Primary Program */}
              <FormField
                control={form.control}
                name="program"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Primary Program</FormLabel>
                    <FormControl>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                        required
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select primary program" />
                        </SelectTrigger>
                        <SelectContent className="z-[110] max-w-[calc(100vw-3rem)]">
                          {programOptions.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Additional Programs */}
              <div className="space-y-2">
                <label
                  htmlFor="additional-program"
                  className="text-sm font-medium"
                >
                  Additional programs
                </label>
                {additionalPrograms.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {additionalPrograms.map((programName) => (
                      <Badge
                        key={programName}
                        variant="secondary"
                        className="gap-1 pr-1"
                      >
                        {programName}
                        <button
                          type="button"
                          onClick={() =>
                            handleRemoveAdditionalProgram(programName)
                          }
                          aria-label={`Remove ${programName}`}
                          className="ml-1 hover:bg-destructive/20 rounded-full p-1.5"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
                {availableToAdd.length > 0 && (
                  <div className="flex gap-2">
                    <Select
                      value=""
                      onValueChange={handleSelectAdditionalProgram}
                    >
                      <SelectTrigger
                        id="additional-program"
                        className="min-w-0 flex-1"
                      >
                        <SelectValue placeholder="Add another program" />
                      </SelectTrigger>
                      <SelectContent className="z-[110] max-w-[calc(100vw-3rem)]">
                        {availableToAdd.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              <FormField
                control={form.control}
                name="join_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Join Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} required />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="parent_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Parent Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Parent Name" {...field} required />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="parent_contact"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Parent Contact</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="10 digits"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        {...field}
                        required
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            {batchesFailed && (
              <div
                role="alert"
                className="col-span-full mx-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/40 p-3 text-sm sm:mx-6"
              >
                Batch timings could not be loaded. You can still save the other
                details; saved batches stay as they are.
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void retryBatches()}
                >
                  Try again
                </Button>
              </div>
            )}
            {enrolledProgramNames.length > 0 && !batchesFailed && (
              <fieldset className="col-span-full mx-4 space-y-3 rounded-lg border p-3 sm:mx-6 sm:p-4">
                <legend className="px-1 text-sm font-medium">
                  Batch timings
                </legend>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {enrolledProgramNames.map((programName) => {
                    const id = 'batch-' + programName.toLowerCase();
                    const days = programTimings(programName).days;
                    return (
                      <div key={programName} className="min-w-0 space-y-1.5">
                        <label htmlFor={id} className="text-sm font-medium">
                          {programName}
                          {days && (
                            <span className="ml-1.5 font-normal text-muted-foreground">
                              {days}
                            </span>
                          )}
                        </label>
                        <Select
                          value={batchFor(programName).choice}
                          onValueChange={(choice) =>
                            editBatch(programName, { choice })
                          }
                        >
                          <SelectTrigger id={id}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="z-[110] max-w-[calc(100vw-3rem)]">
                            <SelectItem value="unassigned">Not set</SelectItem>
                            {batchChoices(programName).map((batch) => {
                              const time = batchTime(programName, batch);
                              return (
                                <SelectItem key={batch} value={batch}>
                                  {batchLabels[batch].en}
                                  {time && ' · ' + time}
                                </SelectItem>
                              );
                            })}
                            {academyBatches
                              .filter(
                                (batch) =>
                                  batchesForProgram([batch], programName)
                                    .length > 0 ||
                                  batchFor(programName).choice ===
                                    'ab:' + batch.id
                              )
                              .map((batch) => (
                                <SelectItem
                                  key={batch.id}
                                  value={'ab:' + batch.id}
                                >
                                  {academyBatchSummary(batch)} ·{' '}
                                  {ageLabel(batch.min_age, batch.max_age)}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                        <Input
                          aria-label={programName + ' custom timing'}
                          value={batchFor(programName).custom}
                          maxLength={120}
                          placeholder="Or type a timing, e.g. Sat & Sun · 8:00 AM"
                          onChange={(event) =>
                            editBatch(programName, {
                              custom: event.target.value,
                            })
                          }
                        />
                      </div>
                    );
                  })}
                </div>
                <label className="flex items-start gap-2 text-sm text-muted-foreground">
                  <Checkbox
                    checked={notifyFamily}
                    onCheckedChange={(checked) =>
                      setNotifyFamily(checked === true)
                    }
                    className="mt-0.5"
                  />
                  Email the batch timings to the family when a batch is set or
                  changed. A typed timing replaces the chosen batch.
                </label>
              </fieldset>
            )}
            <div className="col-span-full grid grid-cols-2 gap-3 px-4 sm:px-6">
              <FormField
                control={form.control}
                name="default_monthly_fee"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Monthly Fee (₹)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        placeholder="2000"
                        {...field}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="discount_percent"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Discount (%)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        placeholder="0"
                        {...field}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="sticky bottom-0 z-10 col-span-full flex justify-end gap-2 border-t bg-card px-4 py-3 sm:px-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  form.formState.isSubmitting ||
                  (!!student && !savedBatches && !batchesFailed)
                }
              >
                {form.formState.isSubmitting
                  ? 'Saving…'
                  : student
                    ? 'Save changes'
                    : 'Add student'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
