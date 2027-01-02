ALTER TABLE public.student_programs
  ADD COLUMN IF NOT EXISTS batch text NOT NULL DEFAULT 'unassigned';

ALTER TABLE public.student_programs
  DROP CONSTRAINT IF EXISTS student_programs_batch_check;

ALTER TABLE public.student_programs
  ADD CONSTRAINT student_programs_batch_check
  CHECK (batch IN ('unassigned', 'morning', 'evening', 'both'));