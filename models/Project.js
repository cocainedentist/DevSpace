const mongoose = require("mongoose");

// id 값들은 문자열(String)로 저장한다. 예) userId: "6b16..." (User 의 _id)
const projectSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true }, // 만든 사람
    name: { type: String, required: true },
    description: { type: String, default: "" },
    members: [String], // 참여한 사용자 id 목록 (만든 사람 포함)
    dueDate: { type: String, default: "" }, // 기한 (yyyy.mm.dd 형식 문자열, 없으면 "")
  },
  { timestamps: true }
);

module.exports = mongoose.model("Project", projectSchema);
