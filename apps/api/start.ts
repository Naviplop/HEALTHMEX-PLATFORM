import "dotenv/config";
import { buildApp } from "./src/app.js";
import { config } from "./src/infrastructure/env.js";

const app = buildApp();

app.listen({ port: config.port, host: config.host }, (err, address) => {
  if (err) {
    console.error(err);
    process.exit(1);
  }
  console.log(`Healthmex API running on ${address}`);
});
