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
  SKIP_ERRORS,
  TAGS_BLACKLIST,
} from "../../config/app.config.js";

export class Rule34API {
  constructor() {
    this.baseUrl = RULE34_BASE_URL;
    this.axiosInstance = this.createAxiosInstance();
    print(`Rule34 API initialized with base URL: ${this.baseUrl}`, "system");
  }

  createAxiosInstance() {
    return axios.create({
      timeout: 30000,
      headers: {
        'User-Agent': 'Kiroku-Rule34-Downloader/1.0'
      }
    });
  }

  convertToApiUrl(url) {
    try {
      const urlObj = new URL(url);
      const params = new URLSearchParams(urlObj.search);
      let tags = params.get("tags") || "";
      
      if (TAGS_BLACKLIST && TAGS_BLACKLIST.length > 0) {
        const blacklistTags = TAGS_BLACKLIST.join(" ");
        tags = tags ? `${tags} ${blacklistTags}` : blacklistTags;
      }

      const apiUrl = new URL(this.baseUrl);
      const apiParams = {
        page: "dapi",
        s: "post", 
        q: "index",
        tags,
        json: "1",
        limit: BASE_POST_LIMIT
      };

      if (RULE34_API_KEY) apiParams.api_key = RULE34_API_KEY;
      if (USER_ID) apiParams.user_id = USER_ID;

      Object.entries(apiParams).forEach(([key, value]) => {
        apiUrl.searchParams.set(key, value);
      });

      return apiUrl.toString();
    } catch (error) {
      _error(`Error converting URL: ${error.message}`);
      throw new Error(`Invalid URL format: ${url}`);
    }
  }

  async fetchApiData(url, page = 0) {
    try {
      const apiUrl = new URL(this.convertToApiUrl(url));
      if (page > 0) apiUrl.searchParams.set("pid", page);

      print(`Fetching ${page > 0 ? `page ${page}` : 'data'} from API`);
      
      const response = await this.axiosInstance.get(apiUrl.toString());
      const data = typeof response.data === "string" ? JSON.parse(response.data) : response.data;
      
      return Array.isArray(data) ? data : [];
    } catch (error) {
      _error(`Error fetching data from Rule34 API: ${error.message}`);
      if (!SKIP_ERRORS) throw error;
      return [];
    }
  }

  async isFileAlreadyDownloaded(post, search) {
    const postId = post.id?.toString();
    if (!postId) return false;

    if (USE_DATABASE) {
      const existingFile = await DatabaseService.isFileDownloaded(postId, post.hash);
      if (existingFile) {
        print(`File already downloaded: ${existingFile.fileName}`);
        return true;
      }
      return false;
    }

    if (search.skipDownloaded) {
      const extension = this.getFileExtension(post.file_url);
      const fileName = `${postId}${extension}`;
      const filePath = path.join(DOWNLOAD_DIR, search.name, fileName);
      return fs.existsSync(filePath);
    }

    return false;
  }

  async recordDownloadedFile(post, localPath, searchName) {
    if (!USE_DATABASE) return;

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
      print(`Recorded to database: ${fileInfo.fileName}`, "info");
    } catch (error) {
      _error(`Error recording file to database: ${error.message}`);
    }
  }

  ensureDirectoryExists(dirPath) {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
      print(`Created directory: ${dirPath}`, "system");
    }
  }

  getFileExtension(fileUrl) {
    try {
      const url = new URL(fileUrl);
      return path.extname(url.pathname) || ".jpg";
    } catch {
      return ".jpg";
    }
  }

  async downloadFile(fileUrl, filePath) {
    try {
      print(`Downloading: ${path.basename(filePath)}`, "data");

      const response = await this.axiosInstance({
        method: "GET",
        url: fileUrl,
        responseType: "stream",
        timeout: 60000,
      });

      const writer = fs.createWriteStream(filePath);
      response.data.pipe(writer);

      return new Promise((resolve, reject) => {
        writer.on("finish", () => {
          print(`Downloaded: ${path.basename(filePath)}`);
          resolve(true);
        });
        writer.on("error", reject);
      });
    } catch (error) {
      _error(`Download failed: ${error.message}`);
      
      if (fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch {}
      }
      
      if (!SKIP_ERRORS) throw error;
      return false;
    }
  }

  async downloadPostsForSearch(search) {
    try {
      print(`Starting download for search: ${search.name}`, "info");

      const searchDir = path.join(DOWNLOAD_DIR, search.name);
      this.ensureDirectoryExists(searchDir);

      let page = 0;
      let totalDownloaded = 0;
      let consecutiveEmptyPages = 0;

      while (consecutiveEmptyPages < 2) {
        print(`Processing page ${page} for search: ${search.name}`, "info");

        const posts = await this.fetchApiData(search.url, page);
        
        if (!posts.length) {
          consecutiveEmptyPages++;
          print(`Empty page ${page} for search: ${search.name}`);
          page++;
          continue;
        }

        consecutiveEmptyPages = 0;
        print(`Found ${posts.length} posts on page ${page}`, "info");

        let pageDownloaded = 0;
        
        for (const post of posts) {
          if (!post.file_url) {
            _error(`No file_url for post ID: ${post.id || "unknown"}`);
            continue;
          }

          if (await this.isFileAlreadyDownloaded(post, search)) {
            continue;
          }

          const extension = this.getFileExtension(post.file_url);
          const fileName = `${post.id || post.hash || Date.now()}${extension}`;
          const filePath = path.join(searchDir, fileName);

          const success = await this.downloadFile(post.file_url, filePath);

          if (success) {
            totalDownloaded++;
            pageDownloaded++;
            await this.recordDownloadedFile(post, filePath, search.name);
          }

          await sleep(DELAY_TIME);
        }

        print(`Page ${page} completed: ${pageDownloaded} new files downloaded`, "success");
        
        if (posts.length < BASE_POST_LIMIT) {
          print(`Reached end of results for search: ${search.name}`, "info");
          break;
        }

        page++;
      }

      print(`Completed search: ${search.name}. Total downloaded: ${totalDownloaded} files`, "info");
    } catch (error) {
      _error(`Error in search ${search.name}: ${error.message}`);
      if (!SKIP_ERRORS) throw error;
    }
  }
}