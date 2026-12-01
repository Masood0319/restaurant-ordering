/**
 * Local development without MongoDB Atlas.
 *
 *   npm run dev:local
 *
 * Starts an in-memory MongoDB (mongodb-memory-server), loads the demo seed into
 * it, then runs `next dev` with MONGODB_URI pointing at that instance.
 * Data lives in memory only: restarting the script resets the demo database.
 */
import { spawn } from "node:child_process";
import { MongoMemoryServer } from "mongodb-memory-server";

const mongod = await MongoMemoryServer.create({
  instance: { dbName: "saffron-table" },
});

const uri = mongod.getUri("saffron-table");
const env = {
  ...process.env,
  MONGODB_URI: uri,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  RESTAURANT_TIMEZONE: process.env.RESTAURANT_TIMEZONE || "America/Los_Angeles",
};

console.log(`In-memory MongoDB ready at ${uri}`);
console.log("Seeding demo data…\n");

function run(command, args, label) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit", env });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${label} exited with code ${code}`));
    });
  });
}

let dev = null;

async function stop(code = 0) {
  if (dev && !dev.killed) dev.kill("SIGTERM");
  await mongod.stop().catch(() => {});
  process.exit(code);
}

process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));

try {
  await run(process.execPath, ["scripts/seed.mjs"], "seed");
} catch (error) {
  console.error(`\n${error.message}`);
  await stop(1);
}

console.log("\nStarting Next.js dev server…\n");
dev = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev"], {
  stdio: "inherit",
  env,
});
dev.on("exit", (code) => stop(code ?? 0));
