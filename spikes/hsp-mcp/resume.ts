// Resume polling from journal.json. Never re-creates an order.
import { readFileSync } from "node:fs";
import { connect, describe } from "./client.ts";
import { poll } from "./pay.ts";
try {
  const j = JSON.parse(readFileSync("journal.json", "utf8"));
  console.log("journal:", j);
  const c = await connect();
  await poll(c, { flow_id: j.flow_id, payment_request_id: j.payment_request_id });
  await c.close();
} catch (e) { console.error("FAILED CLEANLY:", describe(e)); process.exit(1); }
