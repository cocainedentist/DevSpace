const asyncHandler = require("express-async-handler");
const Task = require("../models/Task");
const { loadProjectPage } = require("./projectController");

// 담당: 최서진
// 목록(보드) 화면만 만들어진 상태입니다. 등록·수정·삭제는 projectController.js 를 참고해서 채워주세요.

// 보드 컬럼 (Task 모델의 status 값과 같음)
const columns = [
  { key: "todo", label: "To do" },
  { key: "in-progress", label: "In Progress" },
  { key: "review", label: "Need Review" },
  { key: "done", label: "Done" },
];

// @desc  작업 보드 (프로젝트의 작업 탭)
// @route GET /tasks?projectId=
const getAllTasks = asyncHandler(async (req, res) => {
  const page = await loadProjectPage(req, req.query.projectId);
  if (page.notFound) {
    return res.status(404).render("error", { title: "404", message: "프로젝트를 찾을 수 없습니다." });
  }
  if (!page.project) return res.redirect("/projects"); // 프로젝트가 하나도 없으면 첫 화면으로

  res.render("tasks/index", {
    title: `작업 · ${page.project.name}`,
    greeting: page.greeting,
    myProjects: page.myProjects,
    sharedProjects: page.sharedProjects,
    project: page.project,
    isOwner: page.isOwner,
    members: page.members,
    status: page.status,
    inviteMessage: page.inviteMessage,
    activeTab: "tasks",
    tasks: page.tasks,
    columns,
  });
});

// @route POST /tasks
const createTask = asyncHandler(async (req, res) => {
  // TODO
  res.status(501).render("todo", { title: "작업 관리", route: "POST /tasks" });
});

// @route GET /tasks/:taskId
const getTask = asyncHandler(async (req, res) => {
  // TODO
  res.status(501).render("todo", { title: "작업 관리", route: "GET /tasks/:taskId" });
});

// @route PUT /tasks/:taskId
const updateTask = asyncHandler(async (req, res) => {
  // TODO
  res.status(501).render("todo", { title: "작업 관리", route: "PUT /tasks/:taskId" });
});

// @route DELETE /tasks/:taskId
const deleteTask = asyncHandler(async (req, res) => {
  // TODO
  res.status(501).render("todo", { title: "작업 관리", route: "DELETE /tasks/:taskId" });
});

module.exports = { getAllTasks, createTask, getTask, updateTask, deleteTask };
