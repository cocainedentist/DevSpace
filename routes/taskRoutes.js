/*
  작업 관리 라우트
*/

const express = require("express");
const router = express.Router();
const { getAllTasks, createTask, getTask, updateTask, moveTask, deleteTask } = require("../controllers/taskController");

router.route("/").get(getAllTasks).post(createTask);
router.get("/project/:projectId", getAllTasks); // 프로젝트별 목록
router.put("/:taskId/move", moveTask); // 옆 칸으로 이동
router.route("/:taskId").get(getTask).put(updateTask).delete(deleteTask);

module.exports = router;
