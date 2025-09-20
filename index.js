import { print, _error } from "./src/shared/utils.js";
import { Rule34API } from "./src/module/rule34/rule34_api.js";
import { sequelize } from "./src/teapot/sqlite/sqlite_db.js";

import { SEARCH_LIST, USE_DATABASE } from "./src/config/app.config.js";

async function main() {
  try {
    print("Starting Rule34 downloader...");

    if (USE_DATABASE) {
      const dbInitialized = await initializeDatabase();
      if (!dbInitialized) {
        _error("Failed to initialize database. Exiting...");
        return;
      }
    } else {
      print("Database is disabled in config");
    }

    const api = new Rule34API();

    if (!SEARCH_LIST || SEARCH_LIST.length === 0) {
      _error("No searches configured in config.json");
      return;
    }

    print(`Found ${SEARCH_LIST.length} search(es) to process`);

    for (const search of SEARCH_LIST) {
      if (!search.name || !search.url) {
        _error(`Invalid search configuration: ${JSON.stringify(search)}`);
        continue;
      }

      await api.downloadPostsForSearch(search);
    }

    print("All downloads completed!");
  } catch (error) {
    _error(`Application error: ${error.message}`);
  }
}

async function initializeDatabase() {
  try {
    await sequelize.authenticate();
    print("Database connection established successfully");
    await sequelize.sync();
    print("Database models synchronized");
    
    return true;
  } catch (error) {
    _error(`Unable to connect to the database: ${error.message}`);
    return false;
  }
}

process.on("SIGINT", () => {
  print("Received interrupt signal. Shutting down gracefully...");
  process.exit(0);
});

process.on("SIGTERM", () => {
  print("Received terminate signal. Shutting down gracefully...");
  process.exit(0);
});

main().catch((error) => {
  _error(`Unhandled error: ${error.message}`);
  console.error(error.stack);
  process.exit(1);
});

export default main;
