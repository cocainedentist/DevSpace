/*
  File 스키마 정의
*/

const mongoose = require("mongoose");

const fileSchema = new mongoose.Schema(
  {
    projectId: { type: String, required: true },
    userId: { type: String }, // 업로드 한 사람 id
    fileName: { type: String, required: true }, // 원본 파일명
    filePath: { type: String, required: true }, // 저장 경로
    size: Number,
    description: { type: String, default: "" },
  },
  { timestamps: true },
);

module.exports = mongoose.model("File", fileSchema);
