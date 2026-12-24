export function Logo() {
  return (
    <span className="flex items-center gap-2 font-semibold tracking-tight">
      <svg viewBox="0 0 32 32" aria-hidden="true" className="size-6">
        <rect width="32" height="32" rx="8" className="fill-fd-primary" />
        <path
          d="M11 24V8h7a5 5 0 0 1 0 10h-7"
          fill="none"
          strokeWidth="3.5"
          className="stroke-fd-primary-foreground"
        />
      </svg>
      PaisaKit
    </span>
  );
}
