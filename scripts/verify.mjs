/**
 * Sanity check for a seeded database.
 *
 *   npm run verify
 *
 * Prints collection counts and checks the reservation-slot uniqueness guard.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import mongoose from "mongoose";

const envFile = path.join(process.cwd(), ".env.local");
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (!match) continue;
    if (!process.env[match[1]]) process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
  }
}

if (!process.env.MONGODB_URI) {
  console.error("MONGODB_URI is not set (see .env.example).");
  process.exit(1);
}

await mongoose.connect(process.env.MONGODB_URI, {
  dbName: process.env.MONGODB_DB || undefined,
  serverSelectionTimeoutMS: 15000,
});

const db = mongoose.connection.db;
const names = ["users", "categories", "menuitems", "restauranttables", "orders", "reservations", "reservationslots", "payments", "reviews", "settings"];
let total = 0;

for (const name of names) {
  const count = await db.collection(name).countDocuments();
  total += count;
  console.log(`${name.padEnd(18)} ${count}`);
}

const slots = db.collection("reservationslots");
const duplicate = await slots
  .aggregate([
    { $group: { _id: { table: "$table", date: "$date", time: "$time" }, count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
    { $limit: 1 },
  ])
  .toArray();

const indexes = await slots.indexes();
const hasUniqueIndex = indexes.some(
  (index) => index.unique && index.key.table === 1 && index.key.date === 1 && index.key.time === 1
);

console.log(`\nDocuments total       ${total}`);
console.log(`Double-booking guard  ${hasUniqueIndex ? "unique index present" : "MISSING unique index"}`);
console.log(`Duplicate slots       ${duplicate.length ? "FOUND — reservations need attention" : "none"}`);

await mongoose.disconnect();
process.exit(total === 0 ? 1 : 0);
