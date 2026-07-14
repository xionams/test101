import { formatDateSeparator } from './dateFormat';

export function DateSeparator({ date }: { date: Date | null }) {
  return (
    <div className="date-separator">
      <span>{date ? formatDateSeparator(date) : 'Unknown date'}</span>
    </div>
  );
}
