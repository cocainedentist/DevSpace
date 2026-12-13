/*
  Note 스키마 정의
*/

const mongoose = require("mongoose");

const noteSchema = new mongoose.Schema(
  {
    projectId: { type: String, required: true }, // 프로젝트 id
    userId: { type: String }, // 작성자 id
    title: { type: String, required: true }, // 제목
    content: { type: String, default: "" }, // 내용
  },
  { timestamps: true },
);

module.exports = mongoose.model("Note", noteSchema);
