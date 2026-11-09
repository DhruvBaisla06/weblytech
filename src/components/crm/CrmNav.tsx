"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/crm", label: "Dashboard", exact: true },
  { href: "/crm/leads", label: "Leads" },
  { href: "/crm/tasks", label: "Follow-ups" },
  { href: "/crm/proposals", label: "Proposals" },
  { href: "/crm/portfolio", label: "Portfolio" },
  { href: "/crm/settings", label: "Settings" },
];

export function CrmNav() {
  const path = usePathname();
  return (
    <nav aria-label="CRM">
      <ul className="flex gap-1 overflow-x-auto lg:flex-col">
        {items.map((i) => {
            const active = i.exact ? path === i.href : path.startsWith(i.href);
            return (
              <li key={i.href}>
                <Link
                  href={i.href}
                  aria-current={active ? "page" : undefined}
                  className={`block whitespace-nowrap rounded-control px-3 py-2 text-sm ${active ? "bg-white/10 text-white" : "text-cream-100/70 hover:bg-white/5 hover:text-white"}`}
                >
                  {i.label}
                </Link>
              </li>
            );
          })}
      </ul>
    </nav>
  );
}
