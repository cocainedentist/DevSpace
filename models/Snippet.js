const mongoose = require("mongoose");

const snippetSchema = new mongoose.Schema(
  {
    projectId: { type: String, required: true },
    userId: { type: String }, // 작성자 id
    title: { type: String, required: true },
    code: { type: String, required: true },
    language: { type: String, default: "javascript" },
    category: { type: String, default: "" }, // AI 자동분류 결과
  },
  { timestamps: true }
);

module.exports = mongoose.model("Snippet", snippetSchema);
