import { cn } from '../lib/utils';
import { LOGO_URL, TEMA } from '../utils/tema';

interface AppHeaderProps {
  title: string;
}

export function AppHeader({ title }: AppHeaderProps) {
  return (
    <header className="flex h-14.5 items-center gap-3 border-b border-line px-4.5">
      <img
        src={LOGO_URL}
        alt="Logo JFC"
        className={cn('logo-outline w-auto shrink-0', TEMA === 'laranja' ? 'h-12' : 'h-9')}
      />
      <p className="font-brand text-[22px] leading-7.5 font-bold text-brand">{title}</p>
    </header>
  );
}
