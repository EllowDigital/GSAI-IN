import type { Tables } from '@/services/supabase/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Edit, Plus, History, IndianRupee, Trash2 } from 'lucide-react';
import clsx from 'clsx';
import { getStatusTextAndColor } from '@/utils/feeStatusUtils';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import FeeReminderButton from './FeeReminderButton';

export type FeeStudent = Pick<
  Tables<'students'>,
  | 'name'
  | 'id'
  | 'program'
  | 'profile_image_url'
  | 'parent_name'
  | 'parent_contact'
  | 'parent_email'
  | 'discount_percent'
  | 'default_monthly_fee'
>;

export type FeeRow = {
  student: FeeStudent;
  fee: Tables<'fees'> | null;
  reminderEmail?: string | null;
  programName: string;
  rowKey: string;
  expectedMonthlyFee: number;
};

export interface FeesCardsProps {
  rows: FeeRow[];
  onEditFee: (args: Pick<FeeRow, 'student' | 'fee' | 'programName'>) => void;
  onShowHistory: (student: FeeStudent) => void;
  onDeleteFee?: (args: Pick<FeeRow, 'student' | 'fee' | 'programName'>) => void;
  bulkMode?: boolean;
  selectedIds?: Set<string>;
  onToggleSelect?: (rowKey: string) => void;
  filterMonth: number;
  filterYear: number;
}

export default function FeesCards({
  rows,
  onEditFee,
  onShowHistory,
  onDeleteFee,
  bulkMode = false,
  selectedIds = new Set(),
  onToggleSelect,
  filterMonth,
  filterYear,
}: FeesCardsProps) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return (
      <div className="w-full py-12 text-center">
        <div className="w-16 h-16 mx-auto bg-muted rounded-full flex items-center justify-center mb-4">
          <IndianRupee className="w-8 h-8 text-muted-foreground" />
        </div>
        <p className="text-muted-foreground">
          No students found for the selected filters.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,18rem),1fr))]">
      {rows.map(
        ({
          student,
          fee,
          reminderEmail,
          programName,
          rowKey,
          expectedMonthlyFee,
        }) => {
          const status = fee?.status || 'unpaid';
          const [statusText, statusClass] = getStatusTextAndColor(status);
          const isSelected = selectedIds.has(rowKey);

          return (
            <Card
              key={rowKey}
              className={clsx(
                'admin-panel overflow-hidden transition-colors',
                bulkMode && isSelected
                  ? 'border-primary ring-2 ring-primary/20 shadow-lg'
                  : 'border-border hover:border-primary/30',
                bulkMode && status !== 'paid' && 'cursor-pointer'
              )}
              onClick={() =>
                bulkMode && status !== 'paid' && onToggleSelect?.(rowKey)
              }
            >
              {/* Status indicator bar */}
              <div
                className={clsx(
                  'h-1',
                  status === 'paid' && 'bg-green-500',
                  status === 'partial' && 'bg-amber-500',
                  status === 'unpaid' && 'bg-red-500'
                )}
              />

              <CardContent className="p-3 sm:p-4 flex flex-col gap-3">
                {/* Header */}
                <div className="flex items-start gap-2">
                  {bulkMode && (
                    <Checkbox
                      checked={isSelected}
                      aria-label={
                        'Select ' + student.name + ' · ' + programName
                      }
                      disabled={status === 'paid'}
                      onCheckedChange={() => onToggleSelect?.(rowKey)}
                      className="mt-1 flex-shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    />
                  )}
                  <Avatar className="h-9 w-9 sm:h-10 sm:w-10 ring-2 ring-offset-2 ring-primary/10 flex-shrink-0">
                    {student.profile_image_url ? (
                      <AvatarImage
                        src={student.profile_image_url}
                        alt={student.name}
                      />
                    ) : (
                      <AvatarFallback className="bg-gradient-to-br from-primary/20 to-primary/10 text-primary font-bold text-sm">
                        {student.name?.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    )}
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-sm sm:text-base text-foreground truncate">
                      {student.name}
                    </h4>
                    <p className="text-xs text-muted-foreground truncate">
                      {programName}
                    </p>
                  </div>
                  <span
                    className={clsx(
                      'shrink-0 rounded-full px-2 py-0.5 font-semibold text-[10px] sm:text-xs capitalize',
                      statusClass
                    )}
                  >
                    {statusText}
                  </span>
                </div>

                {/* Fee Details */}
                <div className="grid grid-cols-2 gap-2 p-2 sm:p-3 [overflow-wrap:anywhere] bg-muted/30 rounded-lg text-xs sm:text-sm">
                  <div className="flex flex-col">
                    <span className="text-muted-foreground text-[10px] sm:text-xs">
                      Month
                    </span>
                    <span className="font-medium text-foreground">
                      {String(filterMonth).padStart(2, '0')}/{filterYear}
                    </span>
                  </div>
                  <div className="flex flex-col text-right">
                    <span className="text-muted-foreground text-[10px] sm:text-xs">
                      Fee
                    </span>
                    <span className="font-medium text-foreground">
                      ₹{fee ? fee.monthly_fee : expectedMonthlyFee}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-muted-foreground text-[10px] sm:text-xs">
                      Paid
                    </span>
                    <span className="font-medium text-green-600 dark:text-green-400">
                      {fee ? `₹${fee.paid_amount}` : '-'}
                    </span>
                  </div>
                  <div className="flex flex-col text-right">
                    <span className="text-muted-foreground text-[10px] sm:text-xs">
                      Balance
                    </span>
                    <span
                      className={clsx(
                        'font-medium',
                        fee?.balance_due > 0
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-foreground'
                      )}
                    >
                      {fee ? `₹${fee.balance_due}` : '-'}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                {!bulkMode && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-10 w-full min-w-0 px-2 text-sm rounded-lg"
                      onClick={() => onShowHistory(student)}
                    >
                      <History className="w-3.5 h-3.5 mr-1.5" />
                      History
                    </Button>
                    <div className="min-w-0">
                      {status !== 'paid' && (
                        <FeeReminderButton
                          studentName={student.name}
                          parentName={student.parent_name || 'Parent'}
                          parentContact={student.parent_contact || ''}
                          studentEmail={reminderEmail || ''}
                          parentEmail={student.parent_email || ''}
                          amount={fee ? fee.balance_due : expectedMonthlyFee}
                          month={fee ? fee.month : filterMonth}
                          year={fee ? fee.year : filterYear}
                        />
                      )}
                    </div>
                    <Button
                      variant={fee ? 'secondary' : 'default'}
                      size="sm"
                      onClick={() => onEditFee({ student, fee, programName })}
                      className="h-10 w-full min-w-0 px-2 text-sm rounded-lg"
                    >
                      {fee ? (
                        <>
                          <Edit className="w-3.5 h-3.5 mr-1.5" />
                          Edit
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5 mr-1.5" />
                          Add
                        </>
                      )}
                    </Button>
                    {fee ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          onDeleteFee?.({ fee, student, programName })
                        }
                        className="h-10 w-full min-w-0 rounded-lg px-2 text-sm text-red-700 hover:bg-red-50 hover:text-red-800"
                      >
                        <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                        Delete
                      </Button>
                    ) : (
                      <div />
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        }
      )}
    </div>
  );
}
