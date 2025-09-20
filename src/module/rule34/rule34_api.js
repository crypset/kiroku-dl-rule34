import axios from "axios";
import fs from "fs";
import path from "path";
import { print, _error, sleep } from "../../shared/utils.js";
import { DatabaseService } from "../../service/database.service.js";
import {
  RULE34_BASE_URL,
  RULE34_API_KEY,
  USER_ID,
  BASE_POST_LIMIT,
  DOWNLOAD_DIR,
  DELAY_TIME,
  USE_DATABASE,
} from "../../config/app.config.js";

export class Rule34API {
  constructor() {
    this.baseUrl = RULE34_BASE_URL;
    print(`Rule34 API initialized with base URL: ${this.baseUrl}`);
  }

  /**
   * Перетворює звичайне посилання з rule34.xxx на API посилання
   * @param {string} url - URL з сайту rule34.xxx
   * @returns {string} API URL
   */
  convertToApiUrl(url) {
    try {
      const urlObj = new URL(url);
      const params = new URLSearchParams(urlObj.search);

      const tags = params.get("tags") || "";

      const apiUrl = new URL(this.baseUrl);
      apiUrl.searchParams.set("page", "dapi");
      apiUrl.searchParams.set("s", "post");
      apiUrl.searchParams.set("q", "index");
      apiUrl.searchParams.set("tags", tags);
      apiUrl.searchParams.set("json", "1");
      apiUrl.searchParams.set("limit", BASE_POST_LIMIT);

      if (RULE34_API_KEY) {
        apiUrl.searchParams.set("api_key", RULE34_API_KEY);
      }
      if (USER_ID) {
        apiUrl.searchParams.set("user_id", USER_ID);
      }

      return apiUrl.toString();
    } catch (error) {
      _error(`Error converting URL: ${error.message}`);
      throw new Error(`Invalid URL format: ${url}`);
    }
  }

  /**
   * Отримує дані з API
   * @param {string} url - URL з сайту або готовий API URL
   * @param {Object} options - додаткові параметри
   * @returns {Promise<Object|null>} Дані з API
   */
  async fetchApiData(url) {
    try {
      let apiUrl = this.convertToApiUrl(url);

      print(`Fetching data from: ${apiUrl}`);
      const response = await axios.get(apiUrl);

      if (typeof response.data === "string") {
        try {
          return JSON.parse(response.data);
        } catch (parseError) {
          _error("Received non-JSON response from API");
          return null;
        }
      }

      return response.data;
    } catch (error) {
      _error(`Error fetching data from Rule34 API: ${error.message}`);
      return null;
    }
  }

  async fetchApiDataWithPage(url, page = 0) {
    try {
      let apiUrl = this.convertToApiUrl(url);

      // Додати параметр сторінки
      const urlObj = new URL(apiUrl);
      urlObj.searchParams.set("pid", page);

      print(`Fetching page ${page} from: ${urlObj.toString()}`);
      const response = await axios.get(urlObj.toString());

      if (typeof response.data === "string") {
        try {
          return JSON.parse(response.data);
        } catch (parseError) {
          _error("Received non-JSON response from API");
          return null;
        }
      }

      return response.data;
    } catch (error) {
      _error(`Error fetching data from Rule34 API: ${error.message}`);
      return null;
    }
  }

  async isFileAlreadyDownloaded(post, search) {
    const postId = post.id?.toString();
    const postHash = post.hash;

    if (!postId) {
      return false;
    }

    // Якщо використовується база даних
    if (USE_DATABASE) {
      const existingFile = await DatabaseService.isFileDownloaded(
        postId,
        postHash
      );
      if (existingFile) {
        print(
          `File already downloaded in search '${existingFile.searchName}': ${existingFile.fileName}`
        );
        return true;
      }
      return false;
    }

    // Якщо база даних вимкнена, перевіряти тільки в поточній папці search
    if (search.skipDownloaded) {
      const extension = this.getFileExtension(post.file_url);
      const fileName = `${postId}${extension}`;
      const searchDir = path.join(DOWNLOAD_DIR, search.name);
      const filePath = path.join(searchDir, fileName);

      return fs.existsSync(filePath);
    }

    return false;
  }

  async recordDownloadedFile(post, localPath, searchName) {
    if (!USE_DATABASE) {
      return;
    }

    try {
      const stats = fs.statSync(localPath);
      const fileInfo = {
        postId: post.id?.toString(),
        postHash: post.hash,
        fileUrl: post.file_url,
        localPath,
        fileName: path.basename(localPath),
        searchName,
        tags: post.tags,
        fileSize: stats.size,
        fileExtension: this.getFileExtension(post.file_url),
      };

      await DatabaseService.recordDownloadedFile(fileInfo);
      print(`Recorded to database: ${fileInfo.fileName}`);
    } catch (error) {
      _error(`Error recording file to database: ${error.message}`);
    }
  }

  ensureDirectoryExists(dirPath) {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
      print(`Created directory: ${dirPath}`);
    }
  }

  getFileExtension(fileUrl) {
    try {
      const url = new URL(fileUrl);
      const pathname = url.pathname;
      const extension = path.extname(pathname);
      return extension || ".jpg";
    } catch (error) {
      return ".jpg";
    }
  }

  async downloadFile(fileUrl, filePath) {
    try {
      print(`Downloading: ${fileUrl}`);

      const response = await axios({
        method: "GET",
        url: fileUrl,
        responseType: "stream",
      });

      const writer = fs.createWriteStream(filePath);
      response.data.pipe(writer);

      return new Promise((resolve, reject) => {
        writer.on("finish", () => {
          print(`Downloaded: ${path.basename(filePath)}`);
          resolve(true);
        });
        writer.on("error", (error) => {
          _error(`Download failed: ${error.message}`);
          reject(error);
        });
      });
    } catch (error) {
      _error(`Error downloading file: ${error.message}`);
      return false;
    }
  }

  async downloadPostsForSearch(search) {
    try {
      print(`Starting download for search: ${search.name}`);

      // Створити директорію для цього search
      const searchDir = path.join(DOWNLOAD_DIR, search.name);
      this.ensureDirectoryExists(searchDir);

      let page = 0;
      let totalDownloaded = 0;
      let hasMorePages = true;

      while (hasMorePages) {
        print(`Processing page ${page} for search: ${search.name}`);

        // Отримати дані з API для поточної сторінки
        const posts = await this.fetchApiDataWithPage(search.url, page);

        if (!posts || !Array.isArray(posts) || posts.length === 0) {
          print(
            `No more posts found on page ${page} for search: ${search.name}`
          );
          hasMorePages = false;
          break;
        }

        print(`Found ${posts.length} posts on page ${page} for ${search.name}`);

        // Завантажити кожен пост на цій сторінці
        for (let i = 0; i < posts.length; i++) {
          const post = posts[i];

          if (!post.file_url) {
            _error(`No file_url found for post ID: ${post.id || "unknown"}`);
            continue;
          }

          // Перевірити чи файл вже був завантажений (у будь-якому search)
          const isAlreadyDownloaded = await this.isFileAlreadyDownloaded(
            post,
            search
          );
          if (isAlreadyDownloaded) {
            continue;
          }

          const extension = this.getFileExtension(post.file_url);
          const fileName = `${post.id || post.hash || Date.now()}${extension}`;
          const filePath = path.join(searchDir, fileName);

          // Завантажити файл
          const success = await this.downloadFile(post.file_url, filePath);

          if (success) {
            totalDownloaded++;
            // Записати інформацію про завантажений файл в базу даних
            await this.recordDownloadedFile(post, filePath, search.name);
          } else {
            _error(`Failed to download post ID: ${post.id || "unknown"}`);
          }

          // Затримка між завантаженнями
          await sleep(DELAY_TIME);
        }

        // Перевірити чи потрібно продовжувати
        if (posts.length < BASE_POST_LIMIT) {
          print(
            `Reached end of results (got ${posts.length} posts, expected ${BASE_POST_LIMIT})`
          );
          hasMorePages = false;
        } else {
          page++;
        }
      }

      print(
        `Completed download for search: ${search.name}. Total downloaded: ${totalDownloaded} files`
      );
    } catch (error) {
      _error(
        `Error downloading posts for search ${search.name}: ${error.message}`
      );
    }
  }
}
