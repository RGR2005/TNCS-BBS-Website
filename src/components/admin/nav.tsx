"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { ADMIN_NAV, type NavItem } from "@/lib/admin-nav";

export type { NavItem };
export { ADMIN_NAV };

export function AdminNav({
  newEnquiries = 0,
  isSuper = false,
}: {
  newEnquiries?: number;
  isSuper?: boolean;
}) {
  const pathname = usePathname() ?? "";

  return (
    <nav className="a-nav flex flex-col gap-1" aria-label="Admin sections">
      {ADMIN_NAV.filter((item) => !item.superOnly || isSuper).map((item) => {
        const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className="a-nav-item"
            data-active={active}
            aria-current={active ? "page" : undefined}
          >
            <span className="flex items-center gap-3">
              <span className="w-4 shrink-0 font-mono text-[10px] tracking-[0.14em] text-faint">{item.code}</span>
              {item.label}
            </span>
            {item.href === "/admin/enquiries" && newEnquiries > 0 ? (
              <span className="rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-[#fdf8ef]">
                {newEnquiries}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
