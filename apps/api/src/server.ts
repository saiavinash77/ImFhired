import { buildApp } from "./app.js";
import { config } from "./config.js";

async function start() {
  const app = buildApp();
  await app.listen({
    port: config.PORT,
    host: "0.0.0.0",
  });
}

start().catch((error) => {
  // eslint-disable-next-line no-console
  console.error("Failed to start API server", error);
  process.exit(1);
});
