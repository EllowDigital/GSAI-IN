import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';

type Props = {
  filterMonth: number;
  filterYear: number;
  filterStatus: string;
  filterName: string;
  setFilterMonth: (n: number) => void;
  setFilterYear: (n: number) => void;
  setFilterStatus: (v: string) => void;
  setFilterName: (v: string) => void;
};

const months = Array.from({ length: 12 }, (_, i) =>
  new Date(2020, i, 1).toLocaleString('en-IN', { month: 'short' })
);

export default function FeesFilterBar({
  filterMonth,
  filterYear,
  filterStatus,
  filterName,
  setFilterMonth,
  setFilterYear,
  setFilterStatus,
  setFilterName,
}: Props) {
  const currentYear = new Date().getFullYear();
  const yearOptions = [
    currentYear - 2,
    currentYear - 1,
    currentYear,
    currentYear + 1,
  ];
  const select =
    'h-11 min-w-0 rounded-lg border border-input bg-card px-2 text-sm sm:px-3';

  return (
    <div className="flex flex-wrap gap-2">
      <div className="relative min-w-0 basis-full sm:flex-[1_1_14rem]">
        <Search className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          aria-label="Search by student name"
          placeholder="Search by student name"
          value={filterName}
          onChange={(e) => setFilterName(e.target.value)}
          className="rounded-lg pl-9"
        />
      </div>
      <div className="grid min-w-0 grid-cols-2 gap-2 max-sm:w-full sm:grid-cols-[6rem_6rem_9rem]">
        <select
          aria-label="Month"
          className={select}
          value={filterMonth}
          onChange={(e) => setFilterMonth(Number(e.target.value))}
        >
          {months.map((month, i) => (
            <option key={month} value={i + 1}>
              {month}
            </option>
          ))}
        </select>
        <select
          aria-label="Year"
          className={select}
          value={filterYear}
          onChange={(e) => setFilterYear(Number(e.target.value))}
        >
          {yearOptions.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
        <select
          aria-label="Payment status"
          className={select + ' max-sm:col-span-2'}
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="">All statuses</option>
          <option value="paid">Paid</option>
          <option value="partial">Partial</option>
          <option value="unpaid">Unpaid</option>
        </select>
      </div>
    </div>
  );
}
