interface AppHeaderProps {
  title: string;
}

export function AppHeader({ title }: AppHeaderProps) {
  return (
    <header className="flex h-14.5 items-center gap-3 border-b border-line px-4.5">
      <img
        src="/assets/jfc-logo.png"
        alt="Logo JFC"
        className="logo-outline h-9 w-auto shrink-0"
      />
      <p className="font-brand text-[22px] leading-7.5 font-bold text-brand">{title}</p>
    </header>
  );
}
