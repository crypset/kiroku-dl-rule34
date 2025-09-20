import { Downloaded_File } from "../teapot/models/index.js";
import { sequelize } from "../teapot/sqlite/sqlite_db.js";
import { _error } from "../shared/utils.js";

export class DatabaseService {
  constructor() {}

  static async isFileDownloaded(postId, postHash = null) {
    try {
      const whereCondition = { postId };

      // Якщо є хеш, додати його до умови пошуку
      if (postHash) {
        whereCondition.postHash = postHash;
      }

      const existingFile = await Downloaded_File.findOne({
        where: whereCondition,
      });

      return existingFile;
    } catch (error) {
      _error(`Error checking if file is downloaded: ${error.message}`);
      return null;
    }
  }

  static async recordDownloadedFile(fileInfo) {
    try {
      const {
        postId,
        postHash,
        fileUrl,
        localPath,
        fileName,
        searchName,
        tags,
        fileSize,
        fileExtension,
      } = fileInfo;

      const downloadedFile = await Downloaded_File.create({
        postId,
        postHash,
        fileUrl,
        localPath,
        fileName,
        searchName,
        tags,
        fileSize,
        fileExtension,
      });

      return downloadedFile;
    } catch (error) {
      _error(`Error recording downloaded file: ${error.message}`);
      return null;
    }
  }

  static async removeFileRecord(postId) {
    try {
      const deletedRows = await Downloaded_File.destroy({
        where: { postId },
      });

      return deletedRows > 0;
    } catch (error) {
      _error(`Error removing file record: ${error.message}`);
      return false;
    }
  }

  static async getDownloadStats() {
    try {
      const totalFiles = await Downloaded_File.count();

      const filesBySearch = await Downloaded_File.findAll({
        attributes: [
          "searchName",
          [sequelize.fn("COUNT", sequelize.col("id")), "count"],
        ],
        group: ["searchName"],
        raw: true,
      });

      const filesByExtension = await Downloaded_File.findAll({
        attributes: [
          "fileExtension",
          [sequelize.fn("COUNT", sequelize.col("id")), "count"],
        ],
        group: ["fileExtension"],
        raw: true,
      });

      return {
        totalFiles,
        filesBySearch,
        filesByExtension,
      };
    } catch (error) {
      _error(`Error getting download stats: ${error.message}`);
      return null;
    }
  }
}
