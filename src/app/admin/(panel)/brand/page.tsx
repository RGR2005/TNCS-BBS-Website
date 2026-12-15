import Link from "next/link";
import { PageHead, Card, formatStamp } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import {
  BRAND_SLOTS,
  getBrand,
  listBrandAssets,
  MAX_BRAND_BYTES,
  type BrandAsset,
  type BrandSlot,
} from "@/lib/brand";
import { deleteBrandAction, updateBrandAction } from "@/app/admin/brand-actions";
import { SizedFileInput } from "@/components/admin/sized-file-input";

export const metadata = { title: "Brand" };

const ACCEPT = "image/png,image/jpeg,image/webp";

function Thumb({ src, name, className = "" }: { src: string; name: string; className?: string }) {
  return (
    <div
      className={`flex items-center justify-center border border-line bg-bone p-3 ${className}`}
      style={{
        backgroundImage:
          "linear-gradient(45deg, rgba(23,26,28,0.05) 25%, transparent 25%, transparent 75%, rgba(23,26,28,0.05) 75%), linear-gradient(45deg, rgba(23,26,28,0.05) 25%, transparent 25%, transparent 75%, rgba(23,26,28,0.05) 75%)",
        backgroundSize: "14px 14px",
        backgroundPosition: "0 0, 7px 7px",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={name} className="max-h-20 w-auto max-w-full object-contain" />
    </div>
  );
}

function VersionRow({ asset }: { asset: BrandAsset }) {
  return (
    <li className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3 first:border-t-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={asset.path}
        alt={asset.name}
        className="h-10 w-16 shrink-0 border border-line bg-bone object-contain p-1"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium text-ink">{asset.name}</p>
        <p className="truncate font-mono text-[10px] text-faint">
          {formatStamp(asset.createdAt)} · {Math.max(1, Math.round(asset.bytes / 1024))} KB
          {asset.visible ? " · live" : " · hidden"}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <form action={updateBrandAction}>
          <input type="hidden" name="id" value={asset.id} />
          <input type="hidden" name="visible" value={asset.visible ? "0" : "1"} />
          <button type="submit" className="a-btn a-btn-ghost">
            {asset.visible ? "Hide" : "Use this"}
          </button>
        </form>
        <form action={deleteBrandAction}>
          <input type="hidden" name="id" value={asset.id} />
          <button type="submit" className="a-btn a-btn-danger">
            Delete
          </button>
        </form>
      </div>
    </li>
  );
}

function SlotUpload({
  slot,
  title,
  hint,
}: {
  slot: BrandSlot;
  title: string;
  hint: string;
}) {
  return (
    <form
      action="/api/admin/brand"
      method="post"
      encType="multipart/form-data"
      className="mt-4 space-y-3 border-t border-line px-4 py-4"
    >
      <input type="hidden" name="slot" value={slot} />
      <p className="text-[12px] leading-relaxed text-muted">{hint}</p>
      <label className="flex flex-col gap-1.5">
        <span className="a-field-label">Image</span>
        <SizedFileInput maxEach={MAX_BRAND_BYTES} name="file" accept={ACCEPT} required className="a-input py-2" />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="a-field-label">Name (optional)</span>
        <input
          name="name"
          maxLength={80}
          placeholder={title}
          className="a-input"
        />
      </label>
      <button type="submit" className="a-btn a-btn-primary">
        Upload and go live
      </button>
    </form>
  );
}

export default async function BrandPage() {
  await requireUser();
  const [{ images }, assets] = await Promise.all([getBrand(), listBrandAssets()]);

  return (
    <>
      <PageHead
        eyebrow="Brand · logo"
        title="Logo & brand assets"
        lead="Your logo is the drawing you approved: the bent copper bar, BBS in ink, REBAR in copper and ENGINEERING SERVICES beneath. Replace any version with an upload — PNG, JPEG or WebP, up to 4 MB — and it goes live on every page."
        actions={
          <>
            <Link href="/brand" className="a-btn a-btn-ghost">
              Mark 01 sheet
            </Link>
            <Link href="/admin/editor" className="a-btn a-btn-ghost">
              Visual editor
            </Link>
          </>
        }
      />

      <div className="space-y-6 px-5 py-7 sm:px-8 lg:px-10">
        <div className="grid gap-5 lg:grid-cols-3">
          {BRAND_SLOTS.map((slot) => {
            const versions = assets.filter((asset) => asset.slot === slot.id);
            const active = images[slot.id];
            return (
              <Card key={slot.id} title={slot.label} aside={<span className="a-tag">{versions.length ? `${versions.length} upload${versions.length === 1 ? "" : "s"}` : "shipped"}</span>}>
                <div className="px-4 pt-4">
                  <Thumb src={active} name={slot.label} />
                  <p className="mt-3 break-all font-mono text-[10px] text-faint">{active}</p>
                </div>
                {versions.length ? (
                  <ul className="mt-3">
                    {versions.map((asset) => (
                      <VersionRow key={asset.id} asset={asset} />
                    ))}
                  </ul>
                ) : (
                  <p className="border-t border-line px-4 py-3 text-[12px] text-muted">
                    Using the file we shipped with the site.
                  </p>
                )}
                <SlotUpload slot={slot.id} title={slot.label} hint={slot.help} />
              </Card>
            );
          })}
        </div>

        <Card
          title="More brand assets"
          aside={<span className="a-tag">{assets.filter((a) => a.slot === "extra").length} files</span>}
        >
          <form
            action="/api/admin/brand"
            method="post"
            encType="multipart/form-data"
            className="grid gap-4 border-b border-line px-4 py-4 sm:grid-cols-2"
          >
            <input type="hidden" name="slot" value="extra" />
            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="a-field-label">Image</span>
              <SizedFileInput maxEach={MAX_BRAND_BYTES} name="file" accept={ACCEPT} required className="a-input py-2" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="a-field-label">Name</span>
              <input name="name" maxLength={80} placeholder="Alternate lockup, social card…" className="a-input" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="a-field-label">Note</span>
              <input name="note" maxLength={200} placeholder="Where this one is used" className="a-input" />
            </label>
            <div className="sm:col-span-2">
              <button type="submit" className="a-btn a-btn-primary">
                Add asset
              </button>
            </div>
          </form>

          {assets.filter((asset) => asset.slot === "extra").length ? (
            <ul>
              {assets
                .filter((asset) => asset.slot === "extra")
                .map((asset) => (
                  <li key={asset.id} className="border-b border-line last:border-b-0">
                    <div className="flex flex-wrap items-start gap-4 px-4 py-4">
                      <Thumb src={asset.path} name={asset.name} className="w-40 shrink-0" />
                      <div className="min-w-0 flex-1 space-y-2">
                        <form action={updateBrandAction} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                          <input type="hidden" name="id" value={asset.id} />
                          <input type="hidden" name="slot" value="extra" />
                          <input type="hidden" name="visible" value={asset.visible ? "0" : "1"} />
                          <input name="name" defaultValue={asset.name} maxLength={80} className="a-input" />
                          <input name="note" defaultValue={asset.note} maxLength={200} placeholder="Note" className="a-input" />
                          <button type="submit" className="a-btn a-btn-ghost">
                            Save
                          </button>
                        </form>
                        <p className="break-all font-mono text-[10px] text-faint">
                          {asset.path} · {formatStamp(asset.createdAt)}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <form action={updateBrandAction}>
                            <input type="hidden" name="id" value={asset.id} />
                            <input type="hidden" name="slot" value={asset.slot} />
                            <input type="hidden" name="visible" value={asset.visible ? "0" : "1"} />
                            <button type="submit" className="a-btn a-btn-ghost">
                              {asset.visible ? "Hide" : "Show"}
                            </button>
                          </form>
                          <form action={deleteBrandAction}>
                            <input type="hidden" name="id" value={asset.id} />
                            <button type="submit" className="a-btn a-btn-danger">
                              Delete
                            </button>
                          </form>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
            </ul>
          ) : (
            <p className="px-4 py-6 text-[12px] text-muted">
              Nothing here yet. Add social cards, print versions or the old mark — anything the team
              asks for.
            </p>
          )}
        </Card>

        <p className="max-w-3xl text-[12px] leading-relaxed text-muted">
          Keep the lockup on a transparent background and at least 1 200 px wide. The newest uploaded
          file in a slot is the one the site uses; “Use this” brings an older one back.
        </p>
      </div>
    </>
  );
}
