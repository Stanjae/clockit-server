import { pool } from "../src/db/index.js";
import { seedRoles } from "../src/db/seed/roles_and_permissions.js";
import { seedSubscriptionPlans } from "../src/db/seed/subscription_plans.js";

try {
  await seedRoles();
  await seedSubscriptionPlans();
  console.log("Data seeded successfully.");
} finally {
  await pool.end();
}
