// Things drizzle-kit push cannot express: receipts are insert-only. Run once (idempotent).
import { createDb } from "./client";
const { sql } = createDb();
await sql.query("create or replace function receipts_immutable() returns trigger as $$ begin raise exception 'receipts are insert-only'; end; $$ language plpgsql");
await sql.query("drop trigger if exists receipts_no_update on receipts");
await sql.query("create trigger receipts_no_update before update or delete on receipts for each row execute function receipts_immutable()");
await sql.query("create table if not exists receipts_test (like receipts including all)");
await sql.query("drop trigger if exists receipts_test_no_update on receipts_test");
await sql.query("create trigger receipts_test_no_update before update or delete on receipts_test for each row execute function receipts_immutable()");
console.log("receipts triggers installed (receipts, receipts_test)");
