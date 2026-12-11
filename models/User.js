/*
  User 스키마 정의
*/

const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true }, // 이름
    email: { type: String, required: true, unique: true }, // 이메일
    password: { type: String, required: true }, // 비밀번호
    bio: { type: String, default: "" }, // 한 줄 소개
  },
  { timestamps: true },
);

module.exports = mongoose.model("User", userSchema);
