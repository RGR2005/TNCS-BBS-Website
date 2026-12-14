/**
 * The desk's own screen list, kept out of the client nav component so the
 * server layout can read it too: a value imported from a "use client" module
 * arrives as a client reference, not an array.
 */
export type NavItem = { href: string; label: string; code: string; badge?: number; superOnly?: boolean };

export const ADMIN_NAV: NavItem[] = [
  { href: "/admin/control", label: "Control", code: "00", superOnly: true },
  { href: "/admin", label: "Overview", code: "01" },
  { href: "/admin/editor", label: "Visual editor", code: "02" },
  { href: "/admin/content", label: "Content list", code: "03" },
  { href: "/admin/files", label: "Files", code: "04" },
  { href: "/admin/samples", label: "Samples", code: "05" },
  { href: "/admin/brand", label: "Brand", code: "06" },
  { href: "/admin/colour", label: "Colour", code: "07" },
  { href: "/admin/enquiries", label: "Enquiries", code: "08" },
  { href: "/admin/settings", label: "Settings", code: "09" },
  { href: "/admin/mail", label: "Mail", code: "10" },
  { href: "/admin/visitors", label: "Visitors", code: "11" },
];
