import fs from "fs";
import path from "path";
import os from "os";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "onam-test-"));
process.env.LOCAL_DATA_DIR = dir;
process.env.STORAGE_DRIVER = "local";
process.env.NODE_ENV = "test";
process.env.SESSION_SECRET = "test-secret";
