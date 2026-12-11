const asyncHandler = require("express-async-handler");
const Task = require("../models/Task");
const { loadProjectPage, formatDate } = require("./projectController");

// 담당: 최서진

// 보드 컬럼
const columns = [
  { key: "todo", label: "To do" },
  { key: "in-progress", label: "In Progress" },
  { key: "review", label: "Need Review" },
  { key: "done", label: "Done" },
];

// @desc  작업 보드
// @route GET /tasks/project/:projectId
const getAllTasks = asyncHandler(async (req, res) => {
  const page = await loadProjectPage(req, req.params.projectId);
  if (page.notFound) {
    return res.status(404).render("error", { title: "404", message: "프로젝트를 찾을 수 없습니다.", userName: req.userName });
  }
  if (!page.project) return res.redirect("/projects");

  res.render("tasks/index", {
    title: `작업 · ${page.project.name}`,
    userName: req.userName,
    activeMenu: "tasks",
    activeTab: "tasks",
    myProjects: page.myProjects,
    sharedProjects: page.sharedProjects,
    project: page.project,
    isOwner: page.isOwner,
    members: page.members,
    status: page.status,
    createdDate: page.createdDate,
    updatedDate: page.updatedDate,
    message: null,
    tasks: page.tasks,
    columns,
    formatDate,
  });
});

// @route POST /tasks
const createTask = asyncHandler(async (req, res) => {
  // TODO
  res.status(501).render("todo", { title: "작업 관리", userName: req.userName, activeMenu: "tasks", route: "POST /tasks" });
});

// @route GET /tasks/:taskId
const getTask = asyncHandler(async (req, res) => {
  // TODO
  res.status(501).render("todo", { title: "작업 관리", userName: req.userName, activeMenu: "tasks", route: "GET /tasks/:taskId" });
});

// @route PUT /tasks/:taskId
const updateTask = asyncHandler(async (req, res) => {
  // TODO
  res.status(501).render("todo", { title: "작업 관리", userName: req.userName, activeMenu: "tasks", route: "PUT /tasks/:taskId" });
});

// @route DELETE /tasks/:taskId
const deleteTask = asyncHandler(async (req, res) => {
  // TODO
  res.status(501).render("todo", { title: "작업 관리", userName: req.userName, activeMenu: "tasks", route: "DELETE /tasks/:taskId" });
});

module.exports = { getAllTasks, createTask, getTask, updateTask, deleteTask };
