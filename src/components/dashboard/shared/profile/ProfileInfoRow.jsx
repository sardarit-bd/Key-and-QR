'use client';

/**
 * ProfileInfoRow — responsive key/value row for profile detail cards.
 * Stacks cleanly on narrow mobile screens (375px) and aligns horizontally on sm+.
 */
export function ProfileInfoRow({ label, value, icon: Icon, children }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-4 py-3.5 first:pt-0 last:pb-0">
      <div className="flex items-center gap-2.5 text-muted-foreground shrink-0">
        {Icon && <Icon className="w-4 h-4 shrink-0 text-muted-foreground" />}
        <span className="text-[13px] font-medium">{label}</span>
      </div>
      <div className="text-left sm:text-right text-foreground text-[13px] font-medium flex flex-wrap items-center sm:justify-end gap-2 min-w-0 break-words">
        {children !== undefined ? children : value}
      </div>
    </div>
  );
}

export function ProfileDivider() {
  return <div className="h-px bg-border" />;
}

export default ProfileInfoRow;
