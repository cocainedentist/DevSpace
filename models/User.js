const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    bio: { type: String, default: "" }, // 한 줄 소개
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
