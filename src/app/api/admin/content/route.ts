import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/auth";
import {
  discardDraft,
  draftContent,
  pendingChanges,
  pendingKeys,
  publishDraft,
  publishedContent,
  restoreRevision,
  revisionsFor,
  saveDraft,
} from "@/lib/content";
import {
  hideOnValue,
  readSections,
  sectionKey,
  setSectionHidden,
  setSectionHideOn,
  setSectionOrder,
  showEverySection,
} from "@/lib/sections";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function revalidatePublic() {
  revalidatePath("/", "layout");
}

type Body = {
  intent?: string;
  values?: Record<string, string>;
  keys?: string[];
  key?: string;
  label?: string;
  hidden?: boolean;
  hideOn?: string;
  revisionId?: number;
};

/** The state every write returns, so the editor never has to guess its counts. */
async function snapshot() {
  const [values, published, pending, keys] = await Promise.all([
    draftContent(),
    publishedContent(),
    pendingChanges(),
    pendingKeys(),
  ]);
  return { values, published, pending, pendingKeys: keys, at: new Date().toISOString() };
}

async function sectionState() {
  const all = await readSections();
  return { hidden: all.filter((row) => row.hidden), all };
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Your session has ended. Reload the page and sign in again." },
      { status: 401 }
    );
  }

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "The editor sent an empty request." }, { status: 400 });
  }

  if (body.intent === "save") {
    const { errors, stored } = await saveDraft(body.values ?? {}, user.email);
    return NextResponse.json(
      { ok: errors.length === 0, errors, error: errors[0], stored, ...(await snapshot()) },
      { status: errors.length ? 422 : 200 }
    );
  }

  if (body.intent === "publish") {
    const changed = await publishDraft(user.email, body.keys);
    if (changed.length) revalidatePublic();
    return NextResponse.json({ ok: true, changed, ...(await snapshot()) });
  }

  // One line reverts with { keys: [line] }; the whole draft with no keys.
  if (body.intent === "discard") {
    const changed = await discardDraft(user.email, body.keys);
    if (changed.length) revalidatePublic();
    return NextResponse.json({ ok: true, changed, ...(await snapshot()) });
  }

  if (body.intent === "revisions") {
    return NextResponse.json({
      ok: true,
      key: body.key ?? "",
      revisions: await revisionsFor(body.key ?? ""),
    });
  }

  if (body.intent === "restore") {
    const key = body.key ?? "";
    const value = await restoreRevision(key, Number(body.revisionId), user.email);
    if (value === null) {
      return NextResponse.json({ error: "That earlier value is no longer stored." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, key, value, ...(await snapshot()) });
  }

  if (body.intent === "sections") {
    return NextResponse.json({ ok: true, ...(await sectionState()) });
  }

  // Hide or put back one section of a page. The rule lands in the layout, so
  // the site is revalidated in the same call.
  if (body.intent === "section") {
    const key = sectionKey(body.key);
    if (!key) {
      return NextResponse.json({ error: "That section has no usable name." }, { status: 400 });
    }
    const label = (body.label ?? "").trim();
    if (label.length > 80) {
      return NextResponse.json({ error: "That section name is too long." }, { status: 400 });
    }
    await setSectionHidden(key, label, Boolean(body.hidden), user.email);
    revalidatePublic();
    return NextResponse.json({ ok: true, key, ...(await sectionState()) });
  }

  // Hide one block on phones only or on desktop only.
  if (body.intent === "section-device") {
    const key = sectionKey(body.key);
    if (!key) {
      return NextResponse.json({ error: "That section has no usable name." }, { status: 400 });
    }
    const hideOn = hideOnValue(body.hideOn);
    await setSectionHideOn(key, (body.label ?? "").trim(), hideOn, user.email);
    revalidatePublic();
    return NextResponse.json({ ok: true, key, hideOn, all: await readSections() });
  }

  // A whole page's order, top to bottom, in one write.
  if (body.intent === "section-order") {
    const keys = (body.keys ?? []).filter((entry): entry is string => typeof entry === "string");
    const changed = await setSectionOrder(keys, user.email);
    if (!changed) {
      return NextResponse.json({ error: "That order had no sections in it." }, { status: 400 });
    }
    revalidatePublic();
    return NextResponse.json({ ok: true, changed, all: await readSections() });
  }

  if (body.intent === "sections-reset") {
    const changed = await showEverySection(user.email);
    if (changed) revalidatePublic();
    return NextResponse.json({ ok: true, changed, hidden: [] });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
