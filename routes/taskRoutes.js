const express = require("express");
const router = express.Router();
const { getAllTasks, createTask, getTask, updateTask, deleteTask } = require("../controllers/taskController");

router.route("/").get(getAllTasks).post(createTask);
router.get("/project/:projectId", getAllTasks); // 프로젝트별 작업 보드
router.route("/:taskId").get(getTask).put(updateTask).delete(deleteTask);

module.exports = router;
