import PublicPageIntro from '@/components/public/PublicPageIntro';
import PresenterFilm from '@/components/public/PresenterFilm';
import '@/styles/admission.css';
import React, { useState, useCallback, memo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import {
  AGE_OPTIONS,
  enrollSchema,
  enrollmentRow,
  hasContacts,
  type EnrollFormData,
} from '@/utils/enrollment';
import {
  User,
  Phone,
  BookOpen,
  Shield,
  CheckCircle2,
  CreditCard,
  Star,
  Trophy,
  Users,
  MapPin,
  ChevronRight,
  Info,
  Mail,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  Download,
  Printer,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/services/supabase/client';
import Seo from '@/components/seo/Seo';
import { toast } from '@/hooks/useToast';
import { useDisciplines } from '@/hooks/useDisciplines';
import { cn } from '@/lib/utils';
import { mapSupabaseErrorToFriendly } from '@/utils/errorHandling';

const isStep1Ready = (form: Partial<EnrollFormData>) =>
  (form.studentName?.trim().length || 0) >= 2 && !!form.age && !!form.gender;

const isStep2Ready = (form: Partial<EnrollFormData>) =>
  (form.aadharNumber?.length || 0) === 12 &&
  (form.parentName?.trim().length || 0) >= 2 &&
  hasContacts(form);

const isStep3Ready = (form: Partial<EnrollFormData>) => !!form.program;

const HIGHLIGHTS = [
  { icon: Trophy, label: 'Govt. Recognized' },
  { icon: Star, label: 'ISO 9001 Certified' },
  { icon: Users, label: '500+ Students' },
  { icon: MapPin, label: 'Lucknow Center' },
];

const INPUT_CLASSES =
  'bg-bone/[0.03] border-bone/[0.1] text-bone placeholder:text-bone/65 focus-visible:ring-ember/30 focus-visible:border-ember/50 h-12 rounded-xl backdrop-blur-none transition-all';
const LABEL_CLASSES = 'mb-2 block text-sm font-medium text-bone/85';

const FieldError = memo(({ error, id }: { error?: string; id: string }) => (
  <>
    {error && (
      <p
        id={id}
        className="text-ember text-sm font-medium mt-1.5 flex items-center gap-1 ml-1"
      >
        <Info className="w-3.5 h-3.5" /> {error}
      </p>
    )}
  </>
));

type FormSectionProps = {
  step: number;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  completed: boolean;
  expandAll: boolean;
  activeStep: number;
  onStepChange: (step: number, validatePrevious?: boolean) => void;
  children: React.ReactNode;
};

const FormSection = ({
  step,
  title,
  icon: Icon,
  completed,
  expandAll,
  activeStep,
  onStepChange,
  children,
}: FormSectionProps) => {
  const isOpen = expandAll || activeStep === step;
  const panelId = `enroll-step-panel-${step}`;
  const buttonId = `enroll-step-button-${step}`;

  return (
    <div
      className={cn(
        'border-b border-bone/10 last:border-0',
        isOpen && 'bg-bone/[0.015]'
      )}
    >
      <button
        id={buttonId}
        type="button"
        onClick={() => onStepChange(isOpen && !expandAll ? 0 : step)}
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        className="admission-step-trigger w-full flex items-center justify-between gap-3 p-4 sm:p-5 hover:bg-bone/[0.02] transition-colors"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={cn(
              'shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-all',
              isOpen
                ? 'bg-ember text-ember-foreground shadow-none'
                : 'bg-ink text-bone/65'
            )}
          >
            <Icon className="w-5 h-5" />
          </div>
          <div className="min-w-0 text-left">
            <span className="text-xs font-black uppercase tracking-[0.2em] text-ember">
              Step {step}
            </span>
            <span className="block text-base sm:text-lg font-semibold text-bone leading-tight mt-1">
              {title}
            </span>
            <span
              className={cn(
                'mt-2 inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider',
                completed
                  ? 'bg-ember/10 text-ember border border-ember/30'
                  : 'bg-ink/60 text-bone/60 border border-ink-line/60'
              )}
            >
              {completed ? 'Completed' : 'Incomplete'}
            </span>
          </div>
        </div>
        <ChevronDown
          className={cn(
            'shrink-0 w-5 h-5 text-bone/65 transition-transform duration-500',
            isOpen && 'rotate-180'
          )}
        />
      </button>
      {isOpen && (
        <div
          id={panelId}
          role="region"
          aria-labelledby={buttonId}
          className="overflow-hidden"
        >
          <div className="px-4 pb-6 sm:px-6 sm:pb-8 space-y-6">
            {children}
            {!expandAll && step < 3 && (
              <button
                type="button"
                className="gs-btn w-full"
                onClick={() => onStepChange(step + 1, true)}
              >
                {step === 1
                  ? 'Continue to parent details'
                  : 'Choose your program'}
                <ChevronRight className="size-4" aria-hidden />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
export default function EnrollPage() {
  const [searchParams] = useSearchParams();

  const [activeStep, setActiveStep] = useState<number>(1);
  const [expandAllSections, setExpandAllSections] = useState(false);

  const [form, setForm] = useState<Partial<EnrollFormData>>({
    studentName: '',
    parentName: '',
    age: '',
    gender: '',
    aadharNumber: '',
    program: searchParams.get('program') || '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitWarning, setSubmitWarning] = useState<string>('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const saving = React.useRef(false);
  const [saveError, setSaveError] = useState('');
  const {
    disciplineOptions,
    isLoading: loadingPrograms,
    isError: programError,
    refetch: reloadPrograms,
  } = useDisciplines();
  function selectStep(step: number, validatePrevious = false) {
    // Section headers still allow free navigation. A Continue button validates only the current section.
    if (validatePrevious) {
      const visible =
        step === 2
          ? ['studentName', 'age', 'gender', 'studentEmail', 'studentPhone']
          : ['aadharNumber', 'parentName', 'parentEmail', 'parentPhone'];
      const parsed = enrollSchema.safeParse(form);
      const issues = parsed.success
        ? []
        : parsed.error.issues.filter((issue) =>
            visible.includes(String(issue.path[0]))
          );
      if (issues.length) {
        setErrors(
          Object.fromEntries(
            issues.map((issue) => [String(issue.path[0]), issue.message])
          )
        );
        focusFirstError();
        return;
      }
    }

    setActiveStep(step);
    setExpandAllSections(false);
    if (step)
      requestAnimationFrame(() => {
        const trigger = document.getElementById('enroll-step-button-' + step);
        trigger?.focus({ preventScroll: true });
        trigger?.scrollIntoView({ block: 'start' });
      });
  }
  function focusFirstError() {
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLElement>('#admission-form [aria-invalid=true]')
        ?.focus()
    );
  }
  const step1Completed = isStep1Ready(form);
  const step2Completed = isStep2Ready(form);
  const step3Completed = isStep3Ready(form);

  const handleFieldChange = useCallback(
    (field: keyof EnrollFormData, value: string) => {
      setForm((prev) => ({ ...prev, [field]: value }));
      setErrors((prev) => ({
        ...prev,
        [field]: '',
        ...(field === 'studentEmail' && !form.parentEmail
          ? { parentEmail: '' }
          : {}),
        ...(field === 'studentPhone' && !form.parentPhone
          ? { parentPhone: '' }
          : {}),
      }));

      if (submitWarning) {
        setSubmitWarning('');
      }
    },
    [form.parentPhone, form.parentEmail, submitWarning]
  );

  const validateAndSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving.current) return;
    setSaveError('');
    const result = enrollSchema.safeParse(form);
    if (!result.success) {
      const flatErrors: Record<string, string> = {};
      result.error.issues.forEach((err) => {
        if (err.path[0]) flatErrors[err.path[0] as string] = err.message;
      });
      setErrors(flatErrors);
      focusFirstError();
      setExpandAllSections(true);
      setSubmitWarning(
        `Please fix ${Object.keys(flatErrors).length} highlighted field(s) before submitting.`
      );
      toast.error('Please fill all required fields correctly');
      return;
    }

    // Keep the current panels open so a failed submission is immediately retryable.
    saving.current = true;
    setSubmitWarning('');

    setIsSaving(true);
    const d = result.data;

    const blockWithAadhaarMessage = (message: string) => {
      setErrors((prev) => ({ ...prev, aadharNumber: message }));
      setExpandAllSections(true);
      setSubmitWarning(
        'Please review the highlighted field before submitting.'
      );
      setActiveStep(2);
      focusFirstError();
      toast.error(message);
    };

    const request = new AbortController();
    const timeout = window.setTimeout(() => request.abort(), 30000);
    try {
      const enrollmentId = crypto.randomUUID();
      const { error: insertError } = await supabase
        .from('enrollment_requests')
        .insert(enrollmentRow(d, enrollmentId))
        .abortSignal(request.signal);

      if (insertError) {
        const friendlyInsertError = mapSupabaseErrorToFriendly(insertError);
        if (friendlyInsertError?.field === 'aadharNumber') {
          blockWithAadhaarMessage(friendlyInsertError.message);
          return;
        }

        throw insertError;
      }

      // A failed notification must never cause a second insert.
      void supabase.functions
        .invoke('send-enrollment-received-email', { body: { enrollmentId } })
        .then(({ error }) => {
          if (error)
            console.warn('Enrollment saved. Academy notification unavailable.');
        })
        .catch(() => console.warn('Academy notification unavailable.'));
      setIsSubmitted(true);
      requestAnimationFrame(() =>
        document.getElementById('admission-confirmation')?.focus()
      );
    } catch (err) {
      const message = request.signal.aborted
        ? 'We could not confirm your application. Please contact the academy before submitting again.'
        : mapSupabaseErrorToFriendly(err)?.message ||
          'We could not submit your enrollment right now. Please try again.';
      setSaveError(message);
    } finally {
      window.clearTimeout(timeout);
      saving.current = false;
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-dvh bg-ink-deep selection:bg-ember/30">
      <Seo page="/enroll" />

      <div className="public-page-container relative pb-20 pt-4 sm:pt-7 font-body text-bone">
        <div className="max-w-7xl mx-auto">
          <>
            {!isSubmitted ? (
              <div key="form" className="admission-page">
                <PublicPageIntro
                  embedded
                  eyebrow="Academy admissions"
                  title="Apply for training"
                  accent="in Lucknow."
                  description="Complete the admission form with student and guardian details, your Aadhaar number and your preferred martial arts or fitness program. Confirm fees and class timings with the academy."
                  ctaTo="/faq"
                  ctaLabel="Admissions questions"
                />
                <nav
                  aria-label="Admission options"
                  className="admission-options"
                >
                  <a
                    href="#admission-form"
                    className="admission-option admission-option--online"
                  >
                    <BookOpen
                      className="size-5 shrink-0 text-ember"
                      aria-hidden="true"
                    />
                    <span>
                      <strong>Apply online</strong>
                      <span>Complete the three-step application</span>
                    </span>
                    <ChevronRight
                      className="size-5 shrink-0"
                      aria-hidden="true"
                    />
                  </a>
                  <a href="#offline-admission" className="admission-option">
                    <Printer
                      className="size-5 shrink-0 text-ember"
                      aria-hidden="true"
                    />
                    <span>
                      <strong>Use a printed form</strong>
                      <span>Download, fill in and submit at the academy</span>
                    </span>
                    <ChevronRight
                      className="size-5 shrink-0"
                      aria-hidden="true"
                    />
                  </a>
                </nav>
                <div className="admission-layout">
                  <div className="min-w-0">
                    <form
                      id="admission-form"
                      aria-label="Academy admission"
                      noValidate
                      onSubmit={validateAndSubmit}
                    >
                      <div className="admission-form-heading mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="gs-eyebrow">Online admission</p>
                          <h2 className="mt-2 text-xl sm:text-2xl font-semibold">
                            Your application
                          </h2>
                          <p
                            className="mt-2 text-sm text-bone/65"
                            aria-live="polite"
                          >
                            {
                              [
                                step1Completed,
                                step2Completed,
                                step3Completed,
                              ].filter(Boolean).length
                            }{' '}
                            of 3 steps complete
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setActiveStep(0);
                            setExpandAllSections(!expandAllSections);
                          }}
                          aria-pressed={expandAllSections}
                          className="min-h-11 rounded-xl border-bone/15 bg-bone/[0.03] text-bone/75 hover:bg-bone/[0.07] hover:text-bone"
                        >
                          {expandAllSections ? (
                            <>
                              <ChevronsDownUp className="mr-2 h-4 w-4" />{' '}
                              Collapse all sections
                            </>
                          ) : (
                            <>
                              <ChevronsUpDown className="mr-2 h-4 w-4" /> Expand
                              all sections
                            </>
                          )}
                        </Button>
                      </div>
                      <>
                        {submitWarning && (
                          <div
                            role="alert"
                            className="mb-4 rounded-lg border border-ember/30 bg-ember/10 px-4 py-3"
                          >
                            <p className="text-sm font-semibold text-ember">
                              {submitWarning}
                            </p>
                            <p className="text-xs text-ember mt-1">
                              Required fields are marked with *
                            </p>
                          </div>
                        )}
                      </>
                      <div
                        className="admission-progress mb-4"
                        aria-hidden="true"
                      >
                        {[step1Completed, step2Completed, step3Completed].map(
                          (complete, index) => (
                            <span key={index} data-complete={complete} />
                          )
                        )}
                      </div>
                      <Card className="gs-card text-bone overflow-hidden">
                        <p className="border-b border-bone/10 p-5 text-sm leading-relaxed text-bone/75">
                          Provide at least one mobile number and one email
                          address for the student or parent. Both email
                          addresses will receive account instructions if
                          provided.
                        </p>
                        <FormSection
                          step={1}
                          title="Candidate Profile"
                          icon={User}
                          completed={step1Completed}
                          expandAll={expandAllSections}
                          activeStep={activeStep}
                          onStepChange={selectStep}
                        >
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="md:col-span-2">
                              <Label
                                htmlFor="enroll-studentName"
                                className={LABEL_CLASSES}
                              >
                                Full Legal Name *
                              </Label>
                              <Input
                                id="enroll-studentName"
                                autoComplete="section-student name"
                                aria-required="true"
                                aria-invalid={!!errors.studentName}
                                aria-describedby={
                                  errors.studentName
                                    ? 'error-studentName'
                                    : undefined
                                }
                                placeholder="Enter student name"
                                className={cn(
                                  INPUT_CLASSES,
                                  errors.studentName && 'border-ember/50'
                                )}
                                value={form.studentName || ''}
                                onChange={(e) =>
                                  handleFieldChange(
                                    'studentName',
                                    e.target.value
                                  )
                                }
                              />
                              <FieldError
                                id="error-studentName"
                                error={errors.studentName}
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-3 md:col-span-2 max-[359px]:grid-cols-1">
                              <div className="flex-1">
                                <Label
                                  htmlFor="enroll-age"
                                  className={LABEL_CLASSES}
                                >
                                  Age *
                                </Label>
                                <Select
                                  onValueChange={(v) =>
                                    handleFieldChange('age', v)
                                  }
                                  value={form.age}
                                >
                                  <SelectTrigger
                                    id="enroll-age"
                                    aria-required="true"
                                    aria-invalid={!!errors.age}
                                    aria-describedby={
                                      errors.age ? 'error-age' : undefined
                                    }
                                    className={INPUT_CLASSES}
                                  >
                                    <SelectValue placeholder="Age" />
                                  </SelectTrigger>
                                  <SelectContent className="bg-ink border-ink-line text-bone">
                                    {AGE_OPTIONS.map((a) => (
                                      <SelectItem key={a} value={String(a)}>
                                        {a} yrs
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <FieldError id="error-age" error={errors.age} />
                              </div>
                              <div className="flex-1">
                                <Label
                                  htmlFor="enroll-gender"
                                  className={LABEL_CLASSES}
                                >
                                  Gender *
                                </Label>
                                <Select
                                  onValueChange={(v) =>
                                    handleFieldChange('gender', v)
                                  }
                                  value={form.gender}
                                >
                                  <SelectTrigger
                                    id="enroll-gender"
                                    aria-required="true"
                                    aria-invalid={!!errors.gender}
                                    aria-describedby={
                                      errors.gender ? 'error-gender' : undefined
                                    }
                                    className={INPUT_CLASSES}
                                  >
                                    <SelectValue placeholder="Gender" />
                                  </SelectTrigger>
                                  <SelectContent className="bg-ink border-ink-line text-bone">
                                    <SelectItem value="Male">Male</SelectItem>
                                    <SelectItem value="Female">
                                      Female
                                    </SelectItem>
                                    <SelectItem value="Other">Other</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FieldError
                                  id="error-gender"
                                  error={errors.gender}
                                />
                              </div>
                            </div>
                            <div>
                              <Label
                                htmlFor="enroll-studentEmail"
                                className={LABEL_CLASSES}
                              >
                                Student Email
                              </Label>
                              <div className="relative">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-bone/65" />
                                <Input
                                  id="enroll-studentEmail"
                                  autoComplete="section-student email"
                                  aria-invalid={!!errors.studentEmail}
                                  aria-describedby={
                                    errors.studentEmail
                                      ? 'error-studentEmail'
                                      : undefined
                                  }
                                  type="email"
                                  placeholder="Optional"
                                  className={cn(INPUT_CLASSES, 'pl-11')}
                                  value={form.studentEmail || ''}
                                  onChange={(e) =>
                                    handleFieldChange(
                                      'studentEmail',
                                      e.target.value
                                    )
                                  }
                                />
                              </div>
                              <FieldError
                                id="error-studentEmail"
                                error={errors.studentEmail}
                              />
                            </div>
                            <div>
                              <Label
                                htmlFor="enroll-studentPhone"
                                className={LABEL_CLASSES}
                              >
                                Student Phone
                              </Label>
                              <div className="relative">
                                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-bone/65" />
                                <Input
                                  id="enroll-studentPhone"
                                  autoComplete="section-student tel-national"
                                  aria-invalid={!!errors.studentPhone}
                                  aria-describedby={
                                    errors.studentPhone
                                      ? 'error-studentPhone'
                                      : undefined
                                  }
                                  placeholder="Optional"
                                  type="tel"
                                  inputMode="numeric"
                                  maxLength={10}
                                  className={cn(INPUT_CLASSES, 'pl-11')}
                                  value={form.studentPhone || ''}
                                  onChange={(e) =>
                                    handleFieldChange(
                                      'studentPhone',
                                      e.target.value.replace(/\D/g, '')
                                    )
                                  }
                                />
                              </div>
                              <FieldError
                                id="error-studentPhone"
                                error={errors.studentPhone}
                              />
                            </div>
                          </div>
                        </FormSection>

                        {/* Step 2 */}
                        <FormSection
                          step={2}
                          title="Identity & Parent Details"
                          icon={Shield}
                          completed={step2Completed}
                          expandAll={expandAllSections}
                          activeStep={activeStep}
                          onStepChange={selectStep}
                        >
                          <div className="space-y-5">
                            <div>
                              <Label
                                htmlFor="enroll-aadharNumber"
                                className={LABEL_CLASSES}
                              >
                                Aadhaar Card Number *
                              </Label>
                              <div className="relative">
                                <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-bone/65" />
                                <Input
                                  id="enroll-aadharNumber"
                                  autoComplete="off"
                                  aria-required="true"
                                  aria-invalid={!!errors.aadharNumber}
                                  aria-describedby={
                                    errors.aadharNumber
                                      ? 'error-aadharNumber'
                                      : undefined
                                  }
                                  inputMode="numeric"
                                  placeholder="12-digit number"
                                  maxLength={12}
                                  className={cn(
                                    INPUT_CLASSES,
                                    'pl-11 tracking-[0.2em] font-mono'
                                  )}
                                  value={form.aadharNumber || ''}
                                  onChange={(e) =>
                                    handleFieldChange(
                                      'aadharNumber',
                                      e.target.value.replace(/\D/g, '')
                                    )
                                  }
                                />
                              </div>
                              <FieldError
                                id="error-aadharNumber"
                                error={errors.aadharNumber}
                              />
                            </div>
                            <div className="grid md:grid-cols-2 gap-5">
                              <div className="md:col-span-2">
                                <Label
                                  htmlFor="enroll-parentName"
                                  className={LABEL_CLASSES}
                                >
                                  Parent/Guardian Name *
                                </Label>
                                <Input
                                  id="enroll-parentName"
                                  autoComplete="section-parent name"
                                  aria-required="true"
                                  aria-invalid={!!errors.parentName}
                                  aria-describedby={
                                    errors.parentName
                                      ? 'error-parentName'
                                      : undefined
                                  }
                                  placeholder="Enter guardian name"
                                  className={INPUT_CLASSES}
                                  value={form.parentName || ''}
                                  onChange={(e) =>
                                    handleFieldChange(
                                      'parentName',
                                      e.target.value
                                    )
                                  }
                                />
                                <FieldError
                                  id="error-parentName"
                                  error={errors.parentName}
                                />
                              </div>
                              <div>
                                <Label
                                  htmlFor="enroll-parentEmail"
                                  className={LABEL_CLASSES}
                                >
                                  Parent Email
                                </Label>
                                <Input
                                  id="enroll-parentEmail"
                                  autoComplete="section-parent email"
                                  aria-invalid={!!errors.parentEmail}
                                  aria-describedby={
                                    errors.parentEmail
                                      ? 'error-parentEmail'
                                      : undefined
                                  }
                                  type="email"
                                  placeholder="Optional"
                                  className={INPUT_CLASSES}
                                  value={form.parentEmail || ''}
                                  onChange={(e) =>
                                    handleFieldChange(
                                      'parentEmail',
                                      e.target.value
                                    )
                                  }
                                />
                                <FieldError
                                  id="error-parentEmail"
                                  error={errors.parentEmail}
                                />
                              </div>
                              <div>
                                <Label
                                  htmlFor="enroll-parentPhone"
                                  className={LABEL_CLASSES}
                                >
                                  Parent Mobile
                                </Label>
                                <div className="relative">
                                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-bone/65" />
                                  <Input
                                    id="enroll-parentPhone"
                                    autoComplete="section-parent tel-national"
                                    aria-invalid={!!errors.parentPhone}
                                    aria-describedby={
                                      errors.parentPhone
                                        ? 'error-parentPhone'
                                        : undefined
                                    }
                                    placeholder="10-digit number"
                                    type="tel"
                                    inputMode="numeric"
                                    maxLength={10}
                                    className={cn(INPUT_CLASSES, 'pl-11')}
                                    value={form.parentPhone || ''}
                                    onChange={(e) =>
                                      handleFieldChange(
                                        'parentPhone',
                                        e.target.value.replace(/\D/g, '')
                                      )
                                    }
                                  />
                                </div>
                                <FieldError
                                  id="error-parentPhone"
                                  error={errors.parentPhone}
                                />
                              </div>
                            </div>
                          </div>
                        </FormSection>

                        {/* Step 3 */}
                        <FormSection
                          step={3}
                          title="Program Selection"
                          icon={BookOpen}
                          completed={step3Completed}
                          expandAll={expandAllSections}
                          activeStep={activeStep}
                          onStepChange={selectStep}
                        >
                          <div className="space-y-5">
                            <div>
                              <Label
                                htmlFor="enroll-program"
                                className={LABEL_CLASSES}
                              >
                                Desired Discipline *
                              </Label>
                              <Select
                                onValueChange={(v) =>
                                  handleFieldChange('program', v)
                                }
                                value={form.program}
                              >
                                <SelectTrigger
                                  id="enroll-program"
                                  aria-busy={loadingPrograms}
                                  disabled={
                                    loadingPrograms || !disciplineOptions.length
                                  }
                                  aria-required="true"
                                  aria-invalid={!!errors.program}
                                  aria-describedby={
                                    errors.program ? 'error-program' : undefined
                                  }
                                  className={INPUT_CLASSES}
                                >
                                  <SelectValue
                                    placeholder={
                                      loadingPrograms
                                        ? 'Loading programs…'
                                        : 'Choose discipline'
                                    }
                                  />
                                </SelectTrigger>
                                <SelectContent className="bg-ink border-ink-line text-bone">
                                  {disciplineOptions.map((d) => (
                                    <SelectItem key={d.value} value={d.value}>
                                      {d.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FieldError
                                id="error-program"
                                error={errors.program}
                              />
                              {!loadingPrograms &&
                                (programError || !disciplineOptions.length) && (
                                  <p
                                    role="status"
                                    className="text-sm text-bone/75"
                                  >
                                    Programs are unavailable.{' '}
                                    <button
                                      type="button"
                                      className="gs-link"
                                      onClick={() => void reloadPrograms()}
                                    >
                                      Try again
                                    </button>{' '}
                                    or{' '}
                                    <Link className="gs-link" to="/contact">
                                      contact us
                                    </Link>
                                    .
                                  </p>
                                )}
                            </div>
                            <div>
                              <Label
                                htmlFor="enroll-message"
                                className={LABEL_CLASSES}
                              >
                                Additional Notes / Experience
                              </Label>
                              <Textarea
                                id="enroll-message"
                                aria-invalid={!!errors.message}
                                aria-describedby={
                                  errors.message ? 'error-message' : undefined
                                }
                                maxLength={500}
                                placeholder="Specific goals or requirements..."
                                className={cn(
                                  INPUT_CLASSES,
                                  'h-28 resize-none pt-4'
                                )}
                                value={form.message || ''}
                                onChange={(e) =>
                                  handleFieldChange('message', e.target.value)
                                }
                              />
                              <FieldError
                                id="error-message"
                                error={errors.message}
                              />
                            </div>

                            <div className="pt-4">
                              {saveError && (
                                <p
                                  role="alert"
                                  className="mb-4 rounded-xl border border-ember/30 bg-ember/10 p-4 text-sm text-bone"
                                >
                                  {saveError}
                                </p>
                              )}
                              <Button
                                type="submit"
                                aria-busy={isSaving}
                                disabled={isSaving}
                                className="gs-btn group w-full hover:bg-ember-strong"
                              >
                                {isSaving
                                  ? 'Submitting…'
                                  : 'Submit application'}
                                {!isSaving && (
                                  <ChevronRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                                )}
                              </Button>
                              <p className="mt-4 text-center text-sm text-bone/70">
                                Read our{' '}
                                <Link
                                  className="text-ember underline underline-offset-4"
                                  to="/privacy"
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  privacy policy
                                </Link>{' '}
                                to see how we handle your details.
                              </p>
                            </div>
                          </div>
                        </FormSection>
                      </Card>
                    </form>
                  </div>
                  <aside
                    aria-label="Admission guidance"
                    className="admission-guidance"
                  >
                    <section
                      id="offline-admission"
                      aria-labelledby="offline-admission-title"
                      className="admission-help-card admission-offline"
                    >
                      <p className="gs-eyebrow">Prefer to apply in person?</p>
                      <h2
                        id="offline-admission-title"
                        className="mt-3 text-xl font-semibold text-bone"
                      >
                        Print your admission form
                      </h2>
                      <p className="mt-3 text-sm leading-relaxed text-bone/75">
                        Download the two-page A4 form, fill it in by hand and
                        bring both signed pages to the academy. Include your
                        programme and batch preferences; staff will confirm fees
                        and timings. You can apply offline instead of submitting
                        this online form.
                      </p>
                      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                        <a
                          href="/downloads/ghatak-sports-academy-admission-form.pdf"
                          download="GSAI-Admission-Form.pdf"
                          className="gs-btn !px-4 !text-sm"
                        >
                          <Download
                            className="size-4 shrink-0"
                            aria-hidden="true"
                          />
                          Download admission PDF
                        </a>
                        <a
                          href="/downloads/ghatak-sports-academy-admission-form.pdf"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="gs-btn-ghost !px-4 !text-sm"
                        >
                          <Printer
                            className="size-4 shrink-0"
                            aria-hidden="true"
                          />
                          Open PDF to print
                          <span className="sr-only"> (opens in a new tab)</span>
                        </a>
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-bone/65">
                        Print A4 at actual size. Use the PDF viewer&apos;s Print
                        option. Keep the completed form private and hand it
                        directly to academy staff.
                      </p>
                    </section>
                    <section
                      className="admission-help-card admission-video"
                      aria-labelledby="enrol-video-title"
                    >
                      <div>
                        <p className="gs-eyebrow">How to enrol</p>
                        <h2
                          id="enrol-video-title"
                          className="mt-3 text-xl font-semibold leading-tight text-bone"
                        >
                          Apply online
                          <span className="block text-ember">
                            in three steps.
                          </span>
                        </h2>
                        <p className="mt-3 text-sm leading-relaxed text-bone/75">
                          Have the student&apos;s Aadhaar number, a parent or
                          guardian&apos;s name, a mobile number and an email
                          ready.
                        </p>
                      </div>
                      <div>
                        <PresenterFilm
                          name="How to enrol"
                          src="/assets/videos/how-to-enrol.mp4"
                          poster="/assets/videos/how-to-enrol-poster.webp"
                        />
                        <p className="presenter-feature-note">
                          24 seconds · English with captions · AI-generated
                          presenter, voice and scenes
                        </p>
                      </div>
                    </section>
                    <Link
                      to="/program-finder"
                      className="block rounded-xl border border-ink-line/50 bg-ink p-5 text-bone"
                    >
                      <span className="block text-sm font-semibold text-ember">
                        Not sure which program to choose?
                      </span>
                      <span className="mt-2 block text-sm text-bone/60">
                        Try the AI program finder →
                      </span>
                    </Link>
                    <div className="grid grid-cols-2 gap-3">
                      {HIGHLIGHTS.map((h, i) => (
                        <div
                          key={i}
                          className="p-4 rounded-lg bg-bone/[0.02] border border-bone/[0.05] flex flex-col gap-2"
                        >
                          <h.icon className="w-5 h-5 text-ember" />
                          <span className="text-xs font-bold text-bone/75 uppercase tracking-wider">
                            {h.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </aside>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center min-h-[60vh]">
                <div className="max-w-md w-full text-center gs-card space-y-6 p-6 sm:p-10">
                  <div className="w-20 h-20 bg-ember/10 rounded-full flex items-center justify-center mx-auto border border-ember/20">
                    <CheckCircle2 className="w-10 h-10 text-ember" />
                  </div>
                  <h1 id="admission-confirmation" tabIndex={-1}>
                    Application received
                  </h1>
                  <p className="text-bone/60">
                    A consultant will contact you at{' '}
                    {form.parentPhone || form.studentPhone} within 24 hours for
                    evaluation.
                  </p>
                  <Button
                    asChild
                    className="w-full h-14 rounded-full bg-ember text-ember-foreground hover:bg-ember-strong font-bold text-lg"
                  >
                    <Link to="/">Back to home</Link>
                  </Button>
                </div>
              </div>
            )}
          </>

          {/* Internal link to Programs & Admissions FAQ for SEO + UX */}
          <section className="mt-8 rounded-xl border border-ink-line/50 bg-ink p-5 sm:p-7 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
            <div>
              <h2 className="text-xl font-semibold text-bone">
                Have questions before enrolling?
              </h2>
              <p className="mt-2 text-bone/75 text-sm md:text-base">
                Browse our Programs &amp; Admissions FAQ for details on fees,
                age groups, trial classes, schedules and women-only batches.
              </p>
            </div>
            <Link to="/faq" className="gs-btn-ghost shrink-0 !text-sm">
              Read the Programs &amp; Admissions FAQ
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
