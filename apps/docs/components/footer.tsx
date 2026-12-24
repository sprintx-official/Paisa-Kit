import { repository } from "@/lib/layout.shared";

const columns = [
  {
    title: "Docs",
    links: [
      { text: "Introduction", href: "/docs" },
      { text: "Quickstart", href: "/docs/quickstart" },
      { text: "Payment states", href: "/docs/payment-states" },
    ],
  },
  {
    title: "Project",
    links: [
      { text: "GitHub", href: repository },
      { text: "Contributing", href: `${repository}/blob/main/CONTRIBUTING.md` },
      { text: "Security", href: `${repository}/blob/main/SECURITY.md` },
      { text: "Licence", href: `${repository}/blob/main/LICENSE` },
    ],
  },
  {
    title: "For coding assistants",
    links: [
      { text: "llms.txt", href: "/llms.txt" },
      { text: "llms-full.txt", href: "/llms-full.txt" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t">
      <div className="mx-auto grid w-full max-w-5xl gap-10 px-6 py-14 sm:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <p className="font-semibold tracking-tight">PaisaKit</p>
          <p className="mt-3 max-w-xs text-sm text-fd-muted-foreground">
            Unofficial and not affiliated with any payment provider. Not a hosted service, and it
            never holds money.
          </p>
        </div>
        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <p className="text-sm font-medium">{column.title}</p>
            <ul className="mt-3 space-y-2 text-sm text-fd-muted-foreground">
              {column.links.map((link) => (
                <li key={link.href}>
                  <a className="hover:text-fd-foreground" href={link.href}>
                    {link.text}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}
