const { execSync } = require("node:child_process");

module.exports = async () => {
  process.env.DATABASE_URL =
    "postgresql://postgres:postgres@localhost:5432/mereceu_test";

  execSync("npx prisma migrate reset --force", {
    stdio: "inherit",
    env: process.env,
  });
};
