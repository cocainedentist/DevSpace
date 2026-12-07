const mongoose = require("mongoose");

const noteSchema = new mongoose.Schema(
  {
    projectId: { type: String, required: true },
    userId: { type: String }, // 작성자 id
    title: { type: String, required: true },
    content: { type: String, default: "" },
    category: { type: String, default: "" }, // AI 자동분류 결과
    summary: { type: String, default: "" }, // AI 요약 결과
    priority: { type: String, default: "medium" }, // low / medium / high (중요도 배지)
    hashtags: [String], // 해시태그
  },
  { timestamps: true }
);

module.exports = mongoose.model("Note", noteSchema);
