import * as XLSX from "xlsx";
import prisma from "../db.js"; // see note below if this doesn't work

// ---- CONFIG ----
const FILE_PATH = process.argv[2] || "./applications.xlsx";
const DRY_RUN = process.argv.includes("--dry-run");

// Column order (A to O) matches your sheet
const COL = {
  timestamp: 0,
  email: 1,
  phone: 2,
  title: 3,
  full_name: 4,
  institution: 5,
  discipline: 6,
  research_interests: 7,
  current_research: 8,
  orcid_id: 9,
  membership_type: 10,
  development_needs: 11,
  collaboration_areas: 12,
  heard_about: 13,
  outreach_interests: 14,
};

// ---- HELPERS ----
const clean = (v: unknown, max?: number): string | null => {
  if (v === undefined || v === null) return null;
  const s = String(v).trim();
  if (!s) return null;
  return max ? s.slice(0, max) : s;
};

const parseTimestamp = (v: unknown): Date | null => {
  if (!v) return null;
  if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
  const d = new Date(String(v));
  return isNaN(d.getTime()) ? null : d;
};

// ---- MAIN ----
async function main() {
  const workbook = XLSX.readFile(FILE_PATH, { cellDates: true });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];

  const rows: unknown[][] = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: null,
    blankrows: false,
  });

  const dataRows = rows.slice(1); // skip header row
  console.log(`Found ${dataRows.length} data rows. ${DRY_RUN ? "(DRY RUN)" : ""}\n`);

  let created = 0;
  const duplicates: string[] = [];
  const skipped: { row: number; reason: string }[] = [];
  const failed: { row: number; email: string; reason: string }[] = [];
  const seenEmails = new Set<string>();

  for (let i = 0; i < dataRows.length; i++) {
    const r = dataRows[i];
    const rowNum = i + 2; // Excel row number (1 = header)

    const email = clean(r[COL.email], 255)?.toLowerCase() ?? null;
    const full_name = clean(r[COL.full_name], 255);

    if (!email || !full_name) {
      skipped.push({ row: rowNum, reason: "Missing email or full name" });
      continue;
    }

    if (seenEmails.has(email)) {
      duplicates.push(`${email} (row ${rowNum}, repeated in sheet)`);
      continue;
    }
    seenEmails.add(email);

    const data = {
      submitted_at: parseTimestamp(r[COL.timestamp]),
      email,
      phone: clean(r[COL.phone], 50),
      title: clean(r[COL.title], 50),
      full_name,
      institution: clean(r[COL.institution], 255),
      discipline: clean(r[COL.discipline], 255),
      research_interests: clean(r[COL.research_interests]),
      current_research: clean(r[COL.current_research]),
      orcid_id: clean(r[COL.orcid_id], 50),
      membership_type: clean(r[COL.membership_type], 100),
      development_needs: clean(r[COL.development_needs]),
      collaboration_areas: clean(r[COL.collaboration_areas]),
      heard_about: clean(r[COL.heard_about]),
      outreach_interests: clean(r[COL.outreach_interests]),
    };

    if (DRY_RUN) {
      created++;
      continue;
    }

    try {
      await prisma.membership_applications.create({ data });
      created++;
    } catch (err: any) {
      if (err.code === "P2002") {
        duplicates.push(`${email} (row ${rowNum}, already in DB)`);
      } else {
        failed.push({ row: rowNum, email, reason: err.message?.split("\n").pop() || "Unknown error" });
      }
    }
  }

  console.log("---------- SUMMARY ----------");
  console.log(`${DRY_RUN ? "Would insert" : "Inserted"}: ${created}`);
  console.log(`Duplicates skipped: ${duplicates.length}`);
  console.log(`Invalid rows skipped: ${skipped.length}`);
  console.log(`Failed: ${failed.length}`);

  if (duplicates.length) console.log("\nDuplicates:\n", duplicates.join("\n "));
  if (skipped.length) console.log("\nSkipped:\n", skipped.map((s) => `Row ${s.row}: ${s.reason}`).join("\n "));
  if (failed.length) console.log("\nFailed:\n", failed.map((f) => `Row ${f.row} (${f.email}): ${f.reason}`).join("\n "));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());