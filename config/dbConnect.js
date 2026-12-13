/*
  DB 연결 설정
*/

const mongoose = require("mongoose");
// const dns = require("node:dns");
// DNS 문제 시 주석 해제
// dns.setServers(["8.8.8.8", "1.1.1.1"]);

const dbConnect = async () => {
  try {
    await mongoose.connect(process.env.DB_CONNECT);
    console.log("DB connected");
  } catch (err) {
    console.error(err);
  }
};

module.exports = dbConnect;
