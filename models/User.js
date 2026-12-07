const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true }, // 저장할 때 소문자로 바꿔서 저장 (authController)
    password: { type: String, required: true }, // bcrypt 해시 저장
    bio: { type: String, default: "" }, // 한 줄 소개 (내 정보 수정)
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
