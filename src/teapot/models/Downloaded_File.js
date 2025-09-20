import { DataTypes } from "sequelize";
import { sequelize } from "../sqlite/sqlite_db.js";

export const Downloaded_File = sequelize.define("Downloaded_File", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  postId: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    field: "post_id",
  },
  postHash: {
    type: DataTypes.STRING,
    allowNull: true,
    field: "post_hash",
  },
  fileUrl: {
    type: DataTypes.TEXT,
    allowNull: false,
    field: "file_url",
  },
  fileName: {
    type: DataTypes.STRING,
    allowNull: false,
    field: "file_name",
  },
  searchName: {
    type: DataTypes.STRING,
    allowNull: false,
    field: "search_name",
  },
  tags: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  fileSize: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: "file_size",
  },
  fileExtension: {
    type: DataTypes.STRING,
    allowNull: true,
    field: "file_extension",
  },
});
