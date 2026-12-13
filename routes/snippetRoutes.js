/*
  코드 관리 라우트
*/

const express = require("express");
const router = express.Router();
const { getAllSnippets, newSnippetForm, createSnippet, getSnippet, updateSnippet, downloadSnippet, deleteSnippet } = require("../controllers/snippetController");

router.route("/").get(getAllSnippets).post(createSnippet);
router.get("/project/:projectId", getAllSnippets); // 프로젝트별 목록
router.get("/new/:projectId", newSnippetForm); // 새 코드 창
router.get("/:snippetId/download", downloadSnippet); // 파일로 다운로드
router.route("/:snippetId").get(getSnippet).put(updateSnippet).delete(deleteSnippet);

module.exports = router;
