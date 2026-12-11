const mongoose = require("mongoose");

const projectSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true }, // 만든 사람
    name: { type: String, required: true },
    description: { type: String, default: "" },
    members: [String], // 멤버 id 목록
    dueDate: { type: String, default: "" }, // 기한 (yyyy.mm.dd)
  },
  { timestamps: true }
);

module.exports = mongoose.model("Project", projectSchema);
