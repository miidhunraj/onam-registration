import { SupabaseTableStore } from "../repositories/supabaseTableStore";
import { env } from "../config/env";
async function main() {
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) throw new Error("Missing SUPABASE_URL or SUPABASE_SECRET_KEY");
  const rows = await new SupabaseTableStore<any>("EVENTS").list();
  console.log(`Supabase connection OK. EVENTS rows: ${rows.length}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
