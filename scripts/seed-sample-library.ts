import { statSync } from "node:fs";
import { join } from "node:path";
import { getDb, logAudit } from "../src/lib/db.ts";

/**
 * Puts the continuous footing set that already ships in public/drawings into
 * the file library, so /samples has a real, complete set on a fresh install.
 * Safe to run twice: rows are matched on their public path.
 */

const FOLDER_SLUG = "continuous-footing";

const FILES = [
  {
    path: "/drawings/continuous-footing/cover.webp",
    name: "cover.webp",
    title: "Cover sheet — Continuous footing & slab on grade",
    sheetNo: "00",
    description:
      "Title sheet for the set: project, revision, the sheet list and the codes the details were drawn to.",
    preview: "",
  },
  {
    path: "/drawings/continuous-footing/sheet-1.webp",
    name: "sheet-1.webp",
    title: "Sheet 1 — Reinforcement plan, continuous footing (Part B)",
    sheetNo: "01",
    description:
      "Footing marks, bar callouts by wall type, the building grid and the key plan that ties the two areas together.",
    preview: "",
  },
  {
    path: "/drawings/continuous-footing/sheet-2.webp",
    name: "sheet-2.webp",
    title: "Sheet 2 — Slab on grade plan, wall returns and trench drain",
    sheetNo: "02",
    description:
      "The slab mesh and discrete bars over the plan, the wall returns, and the trench drain along the lower edge with its own detail references.",
    preview: "",
  },
  {
    path: "/drawings/continuous-footing/sheet-3.webp",
    name: "sheet-3.webp",
    title: "Sheet 3 — Sections 1 to 7 and footing details",
    sheetNo: "03",
    description:
      "Sections at the 8 in, 12 in and 16 in walls plus the trench drain, with dowel bar and rebar assembly details.",
    preview: "",
  },
  {
    path: "/drawings/continuous-footing/sheet-4.webp",
    name: "sheet-4.webp",
    title: "Sheet 4 — Sections 8 and 9, lap schedule and wall details",
    sheetNo: "04",
    description:
      "Slab-on-grade and wall sections, the lap schedule with class A and class B splices, bar bending shapes and typical wall arrangements.",
    preview: "",
  },
  {
    path: "/drawings/continuous-footing/continuous-footing-slab-on-grade.pdf",
    name: "continuous-footing-slab-on-grade.pdf",
    title: "Full set (PDF) — Continuous footing & slab on grade",
    sheetNo: "",
    description: "Every sheet in one file, for printing at A1 or sending to the site office.",
    preview: "/drawings/continuous-footing/sheet-1.webp",
  },
];

const db = getDb();
const now = new Date().toISOString();

let folder = (await db.prepare("SELECT id FROM folders WHERE slug = ?").get(FOLDER_SLUG)) as
  | { id: number }
  | undefined;

if (!folder) {
  const created = await db
    .prepare(
      `INSERT INTO folders (name, parent_id, slug, description, cover_path, sort_order, published, created_at)
       VALUES (?, NULL, ?, ?, ?, 0, 1, ?)`
    )
    .run(
      "Continuous footing & slab on grade",
      FOLDER_SLUG,
      "A complete sample set: footing and slab-on-grade plans, seven footing sections, the lap schedule and the issued PDF. Read it as a client would — sheet order, sheet numbers and notes included.",
      "/drawings/continuous-footing/cover.webp",
      now
    );
  folder = { id: Number(created.lastInsertRowid) };
  console.log(`Created folder ${FOLDER_SLUG} (id ${folder.id}).`);
} else {
  console.log(`Folder ${FOLDER_SLUG} already exists (id ${folder.id}).`);
}

const insert = db.prepare(
  `INSERT INTO media (folder_id, name, path, mime, bytes, alt, title, description, sheet_no,
                      preview_path, sort_order, published, created_at)
   VALUES (?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?, 1, ?)`
);

for (const [index, file] of FILES.entries()) {
  const existing = (await db.prepare("SELECT id FROM media WHERE path = ?").get(file.path)) as
    | { id: number }
    | undefined;
  if (existing) continue;
  const bytes = statSync(join("public", file.path.replace(/^\//, ""))).size;
  await insert.run(
    folder!.id,
    file.name,
    file.path,
    file.path.endsWith(".pdf") ? "application/pdf" : "image/webp",
    bytes,
    file.title,
    file.description,
    file.sheetNo,
    file.preview,
    (index + 1) * 10,
    now
  );
  console.log(`Added ${file.path}`);
}

await logAudit("seed", "files.seed", "scripts/seed-sample-library.ts");
console.log("Sample library ready at /samples.");
