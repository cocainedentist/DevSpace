const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
    projectId: { type: String, required: true },
    userId: { type: String }, // 작성자 id
    title: { type: String, required: true },
    content: { type: String, default: "" },
    assignee: { type: String, default: "" }, // 담당자 id
    status: { type: String, default: "todo" }, // todo / in-progress / review / done
    dueDate: { type: String, default: "" }, // 날짜 (yyyy.mm.dd)
    priority: { type: String, default: "" }, // low / medium / high
  },
  { timestamps: true }
);

module.exports = mongoose.model("Task", taskSchema);
