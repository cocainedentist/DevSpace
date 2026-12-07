const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
    projectId: { type: String, required: true },
    title: { type: String, required: true },
    assignee: { type: String, default: "" }, // 담당자 id
    status: { type: String, default: "todo" }, // todo / in-progress / review / done (작업 보드 칸)
    dueDate: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Task", taskSchema);
