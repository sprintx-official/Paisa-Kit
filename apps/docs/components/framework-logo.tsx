import { siExpress, siNestjs, siNextdotjs } from "simple-icons";

const logos = { express: siExpress, next: siNextdotjs, nest: siNestjs };

export type Logo = keyof typeof logos;

export function FrameworkLogo({ name, className }: { name: Logo; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d={logos[name].path} />
    </svg>
  );
}
