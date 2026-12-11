/*
  Project 스키마 정의
*/

const mongoose = require("mongoose");

const projectSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true }, // 만든 사람
    name: { type: String, required: true }, // 프로젝트 이름
    description: { type: String, default: "" }, // 프로젝트 설명
    members: [String], // 멤버 id 목록
    dueDate: { type: String, default: "" }, // 기한 (yyyy.mm.dd)
  },
  { timestamps: true },
);

module.exports = mongoose.model("Project", projectSchema);
