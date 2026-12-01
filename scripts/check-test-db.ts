import { env } from "../src/config/env.js";

if (env.NODE_ENV !== "test" || !URL.canParse(env.DATABASE_URL)) {
  throw new Error("Checks require a valid local test database URL");
}

const databaseUrl = new URL(env.DATABASE_URL);
if (
  !["postgres:", "postgresql:"].includes(databaseUrl.protocol) ||
  !["localhost", "127.0.0.1", "[::1]"].includes(databaseUrl.hostname) ||
  databaseUrl.pathname !== "/clockit_test" ||
  databaseUrl.search !== ""
) {
  throw new Error("Checks require a local clockit_test database URL without query parameters");
}
