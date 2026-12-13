/*
  메모 관리 라우트
*/

const express = require("express");
const router = express.Router();
const { getAllNotes, createNote, getNote, updateNote, deleteNote } = require("../controllers/noteController");

router.get("/project/:projectId", getAllNotes); // 프로젝트별 목록
router.route("/").get(getAllNotes).post(createNote);
router.route("/:noteId").get(getNote).put(updateNote).delete(deleteNote);

module.exports = router;
