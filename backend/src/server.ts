import { createApp } from "./app";
import { env, assertProductionReadiness } from "./config/env";

assertProductionReadiness();

const app = createApp();

app.listen(env.PORT, () => {
  console.log(`Onam backend listening on port ${env.PORT} (storage: ${env.STORAGE_DRIVER})`);
});
