/*
  링크 관리 라우트
*/

const express = require("express");
const router = express.Router();
const { getAllLinks, createLink, getLink, deleteLink } = require("../controllers/linkController");

router.get("/project/:projectId", getAllLinks); // 프로젝트별 목록
router.route("/").get(getAllLinks).post(createLink);
router.route("/:linkId").get(getLink).delete(deleteLink);

module.exports = router;
