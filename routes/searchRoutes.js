/*
  검색 기능 라우트
*/

const express = require("express");
const router = express.Router();
const { search } = require("../controllers/searchController");

router.get("/", search); // 전체 검색

module.exports = router;
