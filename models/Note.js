const mongoose = require("mongoose");

const noteSchema = new mongoose.Schema(
  {
    projectId: { type: String, required: true },
    userId: { type: String }, // 작성자 id
    title: { type: String, required: true },
    content: { type: String, default: "" },
    priority: { type: String, default: "medium" }, // low / medium / high
    hashtags: [String], // 해시태그
  },
  { timestamps: true }
);

module.exports = mongoose.model("Note", noteSchema);
