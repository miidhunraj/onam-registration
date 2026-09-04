import { createApp } from "../src/app";
import { assertProductionReadiness } from "../src/config/env";

assertProductionReadiness();

export default createApp();
