const express = require("express");
const router = express.Router();
const { search } = require("../controllers/searchController");

router.post("/", search); // 검색어는 폼(req.body.keyword)으로 받음

module.exports = router;
