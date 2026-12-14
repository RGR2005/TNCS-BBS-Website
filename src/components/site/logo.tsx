import Link from "next/link";
import { DEFAULT_BRAND, type BrandImages } from "@/lib/brand-shared";
import { company } from "@/lib/site";

/**
 * The real BBS lockup as one asset — copper bent bar, BBS in ink, REBAR in
 * copper, ENGINEERING SERVICES beneath — kept transparent so it sits on bone
 * and on the dark plates. Admins replace any slot at /admin/brand, so nothing
 * here hardcodes the artwork: `brand` carries the active file paths.
 */
export function LogoLockup({
  brand = DEFAULT_BRAND,
  className = "",
  imgClassName = "h-10 w-auto sm:h-11",
}: {
  brand?: BrandImages;
  className?: string;
  imgClassName?: string;
}) {
  return (
    <Link
      href="/"
      aria-label={`${company.name} — home`}
      className={`flex min-h-11 items-center ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={brand.reversed}
        alt={`${company.name} — Engineering Services`}
        className={imgClassName}
        draggable={false}
      />
    </Link>
  );
}

export function LogoMark({
  brand = DEFAULT_BRAND,
  className = "",
  size = 34,
  alt = "",
}: {
  brand?: BrandImages;
  className?: string;
  size?: number;
  alt?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={brand.mark}
      alt={alt}
      width={size}
      height={size}
      className={`object-contain ${className}`}
      draggable={false}
    />
  );
}

/** The lockup on a bone plate, for dark sections where transparency would sink the ink. */
export function LogoPlate({
  brand = DEFAULT_BRAND,
  className = "",
  width = 300,
}: {
  brand?: BrandImages;
  className?: string;
  width?: number;
}) {
  return (
    <div
      className={`inline-flex items-center border border-line bg-bone px-5 py-4 ${className}`}
      style={{ maxWidth: width }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={brand.primary}
        alt={`${company.name} — Engineering Services`}
        className="h-12 w-auto"
        style={{ maxWidth: width - 40 }}
        draggable={false}
      />
    </div>
  );
}
