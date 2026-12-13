/*
  File 스키마 정의
*/

const mongoose = require("mongoose");

const fileSchema = new mongoose.Schema(
  {
    projectId: { type: String, required: true }, // 프로젝트 id
    userId: { type: String }, // 올린 사람 id
    fileName: { type: String, required: true }, // 원본 파일명
    data: { type: Buffer, select: false }, // 파일 내용 (목록 조회 시 제외)
    size: { type: Number }, // 파일 크기 (byte)
    description: { type: String, default: "" }, // 설명
  },
  { timestamps: true },
);

module.exports = mongoose.model("File", fileSchema);
