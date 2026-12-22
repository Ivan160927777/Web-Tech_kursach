const { spawnSync } = require("node:child_process");
const path = require("node:path");
const jest = require("jest");

const env = {
    ...process.env,
    DATABASE_URL: "file:./test.db",
    JWT_SECRET: "test_secret_key_at_least_32_characters_long",
    NODE_ENV: "test"
};

const prismaCli = path.join(__dirname, "..", "node_modules", "prisma", "build", "index.js");
const migration = spawnSync(process.execPath, [prismaCli, "migrate", "deploy"], {
    cwd: path.join(__dirname, ".."),
    env,
    stdio: "inherit"
});

if (migration.status !== 0) {
    process.exit(migration.status || 1);
}

process.env.DATABASE_URL = env.DATABASE_URL;
process.env.JWT_SECRET = env.JWT_SECRET;
process.env.NODE_ENV = env.NODE_ENV;

jest
    .run(["--runInBand", "--forceExit"])
    .then(result => {
        process.exit(result.success === false ? 1 : 0);
    })
    .catch(err => {
        console.error(err);
        process.exit(1);
    });