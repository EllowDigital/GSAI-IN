import { Button } from '@/components/ui/button';
import { Edit, Plus, History, Trash2 } from 'lucide-react';
import { getStatusTextAndColor } from '@/utils/feeStatusUtils';
import { Checkbox } from '@/components/ui/checkbox';
import type { FeesCardsProps } from './FeesCards';

export default function FeesTable({
  rows,
  onEditFee,
  onShowHistory,
  onDeleteFee,
  bulkMode,
  selectedIds,
  onToggleSelect,
  filterMonth,
  filterYear,
}: FeesCardsProps) {
  return (
    <div className="admin-panel overflow-hidden">
      <table className="w-full table-fixed text-left text-sm max-xl:block">
        <thead className="bg-muted/60 text-xs font-medium text-muted-foreground max-xl:sr-only [&_th]:px-3 [&_th]:py-3">
          <tr>
            <th>Student and program</th>
            <th className="w-24">Period</th>
            <th className="w-28 text-right">Fee</th>
            <th className="w-28 text-right">Paid</th>
            <th className="w-28 text-right">Balance</th>
            <th className="w-24">Status</th>
            {!bulkMode && <th className="w-[10rem] text-right">Actions</th>}
          </tr>
        </thead>
        <tbody className="divide-y max-xl:block">
          {rows.map(
            ({ student, fee, programName, rowKey, expectedMonthlyFee }) => {
              const [statusText, statusClass] = getStatusTextAndColor(
                fee?.status || 'unpaid'
              );
              const label = student.name + ' · ' + programName;
              const amounts = [
                ['Fee', fee?.monthly_fee ?? expectedMonthlyFee],
                ['Paid', fee?.paid_amount ?? 0],
                ['Balance', fee?.balance_due ?? expectedMonthlyFee],
              ] as const;
              return (
                <tr
                  key={rowKey}
                  className="hover:bg-muted/40 max-xl:grid max-xl:grid-cols-3 max-xl:items-center max-xl:gap-x-2 max-xl:gap-y-3 max-xl:p-3 xl:[&_td]:p-3 [overflow-wrap:anywhere]"
                >
                  <td className="max-xl:col-span-2 max-xl:row-start-1">
                    <div className="flex min-w-0 items-center gap-3">
                      {bulkMode && (
                        <Checkbox
                          aria-label={'Select ' + label}
                          checked={selectedIds?.has(rowKey)}
                          disabled={fee?.status === 'paid'}
                          onCheckedChange={() => onToggleSelect?.(rowKey)}
                        />
                      )}
                      <div className="min-w-0">
                        <button
                          className="text-left font-medium text-primary hover:underline"
                          onClick={() => onShowHistory(student)}
                        >
                          {student.name}
                        </button>
                        <p className="text-xs text-muted-foreground">
                          {programName}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="max-xl:col-start-1 max-xl:row-start-3">
                    {String(filterMonth).padStart(2, '0')}/{filterYear}
                  </td>
                  {amounts.map(([name, value]) => (
                    <td
                      key={name}
                      className="tabular-nums max-xl:row-start-2 xl:text-right"
                    >
                      <p className="text-xs text-muted-foreground xl:hidden">
                        {name}
                      </p>
                      ₹{value.toLocaleString('en-IN')}
                    </td>
                  ))}
                  <td className="max-xl:col-start-3 max-xl:row-start-1 max-xl:text-right">
                    <span
                      className={
                        'inline-block rounded-full px-2 py-1 text-xs font-semibold ' +
                        statusClass
                      }
                    >
                      {statusText}
                    </span>
                  </td>
                  {!bulkMode && (
                    <td className="max-xl:col-span-2 max-xl:row-start-3">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Button
                          size="icon"
                          variant="outline"
                          aria-label={'Payment history for ' + student.name}
                          title="Payment history"
                          onClick={() => onShowHistory(student)}
                        >
                          <History />
                        </Button>
                        <Button
                          size="icon"
                          variant={fee ? 'outline' : 'default'}
                          aria-label={
                            (fee ? 'Edit payment for ' : 'Add payment for ') +
                            label
                          }
                          title={fee ? 'Edit payment' : 'Add payment'}
                          onClick={() =>
                            onEditFee({ student, fee, programName })
                          }
                        >
                          {fee ? <Edit /> : <Plus />}
                        </Button>
                        {fee && (
                          <Button
                            size="icon"
                            variant="outline"
                            className="text-red-700 hover:bg-red-50 hover:text-red-800"
                            aria-label={'Delete payment for ' + label}
                            title="Delete payment"
                            onClick={() =>
                              onDeleteFee?.({ fee, student, programName })
                            }
                          >
                            <Trash2 />
                          </Button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              );
            }
          )}
        </tbody>
      </table>
    </div>
  );
}
