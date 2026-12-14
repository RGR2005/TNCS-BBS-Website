import type { SocialLink } from "@/lib/settings-shared";

const PATHS: Record<SocialLink["id"], string> = {
  instagram:
    "M12 2.2c3.2 0 3.6 0 4.9.07 1.2.06 1.8.25 2.2.42.6.23 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1 .4 2.2.1 1.3.1 1.7.1 4.9s0 3.6-.1 4.9c0 1.2-.2 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1 .4-2.2.4-1.3.1-1.7.1-4.9.1s-3.6 0-4.9-.1c-1.2 0-1.8-.2-2.2-.4-.6-.2-1-.5-1.4-.9-.4-.4-.7-.8-.9-1.4-.2-.4-.4-1-.4-2.2C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.9c0-1.2.2-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1-.4 2.2-.4C8.4 2.2 8.8 2.2 12 2.2Zm0 5.3a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Zm0 7.4a2.9 2.9 0 1 1 0-5.8 2.9 2.9 0 0 1 0 5.8Zm5.7-7.6a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0Z",
  linkedin:
    "M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3V9Zm7 0h3.8v1.7h.06c.53-1 1.83-2.05 3.76-2.05C21.6 8.65 23 10.6 23 14v7h-4v-6.2c0-1.5-.54-2.5-1.87-2.5-1.02 0-1.63.68-1.9 1.34-.1.24-.13.57-.13.9V21h-4V9Z",
  facebook:
    "M13.5 21v-7.6h2.6l.4-3h-3V8.5c0-.87.24-1.46 1.49-1.46H17V4.35A20 20 0 0 0 14.7 4.2c-2.3 0-3.87 1.4-3.87 3.98V10.4H8.2v3h2.63V21h2.67Z",
  youtube:
    "M21.6 7.2a2.5 2.5 0 0 0-1.76-1.77C18.25 5 12 5 12 5s-6.25 0-7.84.43A2.5 2.5 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.76 1.77C5.75 19 12 19 12 19s6.25 0 7.84-.43a2.5 2.5 0 0 0 1.76-1.77C22 15.2 22 12 22 12s0-3.2-.4-4.8ZM10 15.2V8.8l5.2 3.2-5.2 3.2Z",
  x: "M17.5 3h3.2l-7 8 7.3 10h-5.6l-4.4-6.1L5.8 21H2.6l7.3-8.4L2.9 3h5.7l4.1 5.7L17.5 3Zm-1.1 15.9h1.8L7.6 4.9H5.7l10.7 14Z",
  whatsapp:
    "M12.04 2C6.6 2 2.2 6.4 2.2 11.84c0 1.9.53 3.68 1.46 5.2L2 22l5.1-1.62a9.8 9.8 0 0 0 4.94 1.33c5.44 0 9.84-4.4 9.84-9.84S17.5 2 12.04 2Zm5.7 13.9c-.24.68-1.4 1.3-1.94 1.35-.54.05-1.03.24-3.48-.9-2.94-1.4-4.74-4.5-4.88-4.7-.14-.2-1.16-1.63-1.16-3.1 0-1.5.78-2.23 1.06-2.53.28-.3.6-.38.8-.38h.58c.19 0 .44-.03.68.53.25.6.86 2.1.94 2.25.08.15.13.32.02.51-.1.2-.16.32-.32.5l-.48.55c-.16.16-.32.33-.14.66.18.32.8 1.36 1.72 2.2 1.18 1.08 2.17 1.4 2.48 1.56.31.15.49.13.67-.08.18-.2.78-.9.99-1.21.2-.31.4-.25.67-.15.28.1 1.76.83 2.06.98.3.15.5.23.57.36.07.13.07.76-.17 1.44Z",
};

const LABELS: Record<SocialLink["id"], string> = {
  instagram: "Instagram",
  linkedin: "LinkedIn",
  facebook: "Facebook",
  youtube: "YouTube",
  x: "X",
  whatsapp: "WhatsApp",
};

export function SocialLinks({
  links,
  className = "",
  size = 18,
}: {
  links: SocialLink[];
  className?: string;
  size?: number;
}) {
  if (!links.length) return null;
  return (
    <ul className={`flex flex-wrap items-center gap-2 ${className}`}>
      {links.map((link) => (
        <li key={link.id}>
          <a
            href={link.href}
            target="_blank"
            rel="noopener noreferrer me"
            aria-label={`${LABELS[link.id]} — opens in a new tab`}
            title={LABELS[link.id]}
            className="flex h-9 w-9 items-center justify-center border border-line text-ink-2 transition-colors hover:border-accent hover:text-accent"
          >
            <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d={PATHS[link.id]} />
            </svg>
          </a>
        </li>
      ))}
    </ul>
  );
}
