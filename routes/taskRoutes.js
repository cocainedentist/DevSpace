const express = require("express");
const router = express.Router();
const { getAllTasks, createTask, getTask, updateTask, toggleTask, deleteTask } = require("../controllers/taskController");

router.route("/").get(getAllTasks).post(createTask);
router.get("/project/:projectId", getAllTasks); // 프로젝트별 목록
router.put("/:taskId/done", toggleTask); // 완료 전환
router.route("/:taskId").get(getTask).put(updateTask).delete(deleteTask);

module.exports = router;
