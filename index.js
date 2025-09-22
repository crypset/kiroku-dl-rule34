import { print, _error, banner } from "./src/shared/utils.js";
import { Rule34API } from "./src/module/rule34/rule34_api.js";
import { sequelize } from "./src/teapot/sqlite/sqlite_db.js";

import { SEARCH_LIST, USE_DATABASE } from "./src/config/app.config.js";
import { WELCOM_MESSAGE, SUB_TITLE } from "./src/shared/message.js";

async function main() {
  try {
    banner(WELCOM_MESSAGE, SUB_TITLE);

    print("Starting Rule34 downloader...", "system");

    if (USE_DATABASE) {
      const dbInitialized = await initializeDatabase();
      if (!dbInitialized) {
        _error("Failed to initialize database. Exiting...");
        return;
      }
    } else {
      print("Database is disabled in config", "system");
    }

    const api = new Rule34API();

    if (!SEARCH_LIST || SEARCH_LIST.length === 0) {
      print("No searches configured in config.json", "warning");
      return;
    }

    print(`Found ${SEARCH_LIST.length} search(es) to process`, "info");

    for (const search of SEARCH_LIST) {
      if (!search.name || !search.url) {
        print(`Invalid search configuration: ${JSON.stringify(search)}`, "error");
        continue;
      }

      await api.downloadPostsForSearch(search);
    }

    print("All downloads completed!", "success");
  } catch (error) {
    console.log(error);
    _error(`Application error: ${error.message}`);
  }
}

async function initializeDatabase() {
  try {
    await sequelize.authenticate();
    print("Database connection established successfully", "system");
    await sequelize.sync();
    print("Database models synchronized", "system");

    return true;
  } catch (error) {
    _error(`Unable to connect to the database: ${error.message}`);
    return false;
  }
}

process.on("SIGINT", () => {
  print("Received interrupt signal. Shutting down gracefully...", "system");
  process.exit(0);
});

process.on("SIGTERM", () => {
  print("Received terminate signal. Shutting down gracefully...", "system");
  process.exit(0);
});

main().catch((error) => {
  _error(`Unhandled error: ${error.message}`);
  console.error(error.stack);
  process.exit(1);
});

export default main;
