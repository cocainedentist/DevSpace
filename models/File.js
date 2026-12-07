const mongoose = require("mongoose");

const fileSchema = new mongoose.Schema(
  {
    projectId: { type: String, required: true },
    userId: { type: String }, // 올린 사람 id
    fileName: { type: String, required: true }, // 원본 파일명
    filePath: { type: String, required: true }, // uploads/ 안의 저장 경로
    size: Number,
    description: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("File", fileSchema);
