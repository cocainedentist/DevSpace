/*
  Snippet 스키마 정의
*/

const mongoose = require("mongoose");

const snippetSchema = new mongoose.Schema(
  {
    projectId: { type: String, required: true }, // 프로젝트 id
    userId: { type: String }, // 작성자 id
    title: { type: String, required: true }, // 제목
    code: { type: String, required: true }, // 코드
    language: { type: String, default: "javascript" }, // 언어
  },
  { timestamps: true },
);

module.exports = mongoose.model("Snippet", snippetSchema);
