import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

const SHEET_URL = Deno.env.get("GOOGLE_SHEET_CSV_URL")!;

/* ---------------------------------- */
/* ROBUST CSV PARSER (handles quotes) */
/* ---------------------------------- */
function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  const lines = text.split(/\r?\n/);

  for (const line of lines) {
    if (!line.trim()) continue;

    const cols: string[] = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];

      if (char === `"`) {
        if (inQuotes && line[i + 1] === `"`) {
          current += `"`;
          i++;
        } else {
          inQuotes = !inQuotes;
        }
        continue;
      }

      if (char === "," && !inQuotes) {
        cols.push(current);
        current = "";
        continue;
      }

      current += char;
    }

    cols.push(current);
    rows.push(cols);
  }

  return rows;
}

/* ---------------------------------- */
/* SAFE SHEET FETCH (retry + cache bust) */
/* ---------------------------------- */
async function fetchSheet(): Promise<string> {

  for (let attempt = 1; attempt <= 3; attempt++) {

    console.log(`🌐 Fetch attempt ${attempt}`);

    const res = await fetch(`${SHEET_URL}&t=${Date.now()}`);

    if (!res.ok) {
      console.log("❌ Sheet fetch failed:", res.status);
      continue;
    }

    let text = await res.text();

    text = text.replace(/^\uFEFF/, "");

    // Validate CSV structure
    if (text.includes("id,name,email")) {
      console.log("✅ CSV fetch success");
      return text;
    }

    console.log("⚠️ CSV looks incomplete. Retrying...");
    await new Promise(r => setTimeout(r, 2000));
  }

  throw new Error("Failed to fetch complete CSV");
}

/* ---------------------------------- */
/* EDGE FUNCTION */
/* ---------------------------------- */
Deno.serve(async () => {

  console.log("🚀 CRON INVOKED");

  try {

    /* ---------------- FETCH SHEET ---------------- */
    console.log("🔄 Fetching sheet...");

    const csv = await fetchSheet();

    console.log("📄 CSV sample:", csv.slice(0, 150));

    /* ---------------- PARSE CSV ---------------- */
    const parsed = parseCSV(csv);

    console.log("📊 Total CSV rows:", parsed.length);

    if (parsed.length <= 1) {
      console.log("⚠️ No data rows found");
      return new Response("No data");
    }

    const rows: any[] = [];

    /* ---------------- PROCESS ROWS ---------------- */
    for (let i = 1; i < parsed.length; i++) {

      const r = parsed[i];

      if (!r || r.length < 6) {
        console.warn("⚠️ Skipping invalid row:", r);
        continue;
      }

      const id = Number(r[0]);
      if (isNaN(id)) continue;

      let state = r[5]?.trim() || null;

      // Fix string "null"
      if (state === "null") state = null;

      rows.push({
        id,
        name: r[1]?.trim() || null,
        email: r[2]?.trim() || null,
        status: r[3]?.trim() || null,
        created_at: r[4]
          ? new Date(r[4]).toISOString()
          : null,
        state
      });
    }

    console.log("✅ Parsed valid rows:", rows.length);

    if (rows.length === 0) {
      console.log("⚠️ No valid rows to insert");
      return new Response("No valid rows");
    }

    /* ---------------- UPSERT ---------------- */
    const { data, error } = await supabase
      .from("sync_leads")
      .upsert(rows, { onConflict: "id" })
      .select();

    if (error) throw error;

    console.log("📦 UPSERT RESULT:", data?.length);
    console.log("🎉 UPSERT SUCCESS");

    return new Response(
      JSON.stringify({
        success: true,
        synced: data?.length
      }),
      { headers: { "Content-Type": "application/json" } }
    );

  } catch (err: any) {

    console.error("🔥 FUNCTION ERROR:", err);

    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500 }
    );
  }
});
