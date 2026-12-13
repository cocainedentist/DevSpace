/*
  Link 스키마 정의
*/

const mongoose = require("mongoose");

const linkSchema = new mongoose.Schema(
  {
    projectId: { type: String, required: true }, // 프로젝트 id
    userId: { type: String }, // 작성자 id
    title: { type: String, required: true }, // 제목
    url: { type: String, required: true }, // 주소
    description: { type: String, default: "" }, // 설명
  },
  { timestamps: true },
);

module.exports = mongoose.model("Link", linkSchema);
