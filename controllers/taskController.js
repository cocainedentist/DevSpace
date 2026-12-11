/*
  작업 관리
*/

const asyncHandler = require("express-async-handler");
const Task = require("../models/Task");
const Project = require("../models/Project");
const User = require("../models/User");
const {
  loadProjectPage,
  formatDate,
  formatDueDate,
} = require("./projectController");
const hoverLayout = "layouts/hoverLayout";

// 작업 상태
const statuses = [
  { key: "todo", label: "To do" },
  { key: "in-progress", label: "In Progress" },
  { key: "review", label: "Need Review" },
  { key: "done", label: "Done" },
];

// 우선순위
const priorityMarks = { "": "", low: "!", medium: "!!", high: "!!!" };

// 내가 멤버인 프로젝트의 작업 찾기
const findMyTask = async (req) => {
  const task = await Task.findById(req.params.taskId);
  if (!task) return null;
  const project = await Project.findOne({
    _id: task.projectId,
    members: req.userId,
  });
  if (!project) return null;
  return { task, project };
};

// 프로젝트 멤버 목록
const loadMembers = async (project) => {
  const members = [];
  for (let i = 0; i < project.members.length; i++) {
    const user = await User.findById(project.members[i]);
    if (user) members.push({ id: String(user._id), name: user.name });
  }
  return members;
};

// 404
const notFound = (req, res) => {
  res.status(404).render("error", {
    title: "404",
    message: "작업을 찾을 수 없습니다.",
    userName: req.userName,
  });
};

// @desc  작업 목록
// @route GET /tasks/project/:projectId
const getAllTasks = asyncHandler(async (req, res) => {
  const page = await loadProjectPage(req, req.params.projectId);
  if (page.notFound) {
    // error - 404
    return res.status(404).render("error", {
      title: "404",
      message: "프로젝트를 찾을 수 없습니다.",
      userName: req.userName,
    });
  }
  if (!page.project) return res.redirect("/projects");

  const tasks = await Task.find({ projectId: String(page.project._id) }).sort({
    createdAt: "asc",
  });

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
    summary: page.summary,
    createdDate: page.createdDate,
    updatedDate: page.updatedDate,
    message: null,
    tasks,
    statuses,
    priorityMarks,
    today: formatDate(new Date()),
  });
});

// @desc  작업 추가
// @route POST /tasks
const createTask = asyncHandler(async (req, res) => {
  const { projectId, title, status } = req.body;
  const project = await Project.findOne({
    _id: projectId,
    members: req.userId,
  });
  if (!project) return notFound(req, res);

  if (title) {
    await Task.create({
      projectId,
      userId: req.userId,
      title,
      status: status || "todo",
    });
  }
  res.redirect(`/tasks/project/${projectId}`);
});

// @desc  작업 세부사항
// @route GET /tasks/:taskId
const getTask = asyncHandler(async (req, res) => {
  const found = await findMyTask(req);
  if (!found) return notFound(req, res);
  res.render("tasks/edit", {
    title: "세부사항",
    task: found.task,
    members: await loadMembers(found.project),
    statuses,
    error: null,
    layout: hoverLayout,
    closeHref: `/tasks/project/${found.task.projectId}`,
  });
});

// @desc  작업 수정
// @route PUT /tasks/:taskId
const updateTask = asyncHandler(async (req, res) => {
  const found = await findMyTask(req);
  if (!found) return notFound(req, res);
  const task = found.task;

  const { title, content, dueDate, priority, status, assignee } = req.body;
  const due = formatDueDate(dueDate);

  let error = null;
  if (!title) error = "제목을 입력하세요.";
  else if (due === null)
    error = "존재하지 않는 날짜입니다. 날짜를 다시 확인하세요.";
  if (error) {
    return res.status(400).render("tasks/edit", {
      title: "세부사항",
      task: {
        _id: task._id,
        projectId: task.projectId,
        title,
        content,
        dueDate,
        priority,
        status,
        assignee,
      },
      members: await loadMembers(found.project),
      statuses,
      error,
      layout: hoverLayout,
      closeHref: `/tasks/project/${task.projectId}`,
    });
  }

  task.title = title;
  task.content = content;
  task.dueDate = due;
  task.priority = priority || "";
  task.status = status || "todo";
  task.assignee = assignee || "";
  await task.save();
  res.redirect(`/tasks/project/${task.projectId}`);
});

// @desc  다음 상태로 이동
// @route PUT /tasks/:taskId/move
const moveTask = asyncHandler(async (req, res) => {
  const found = await findMyTask(req);
  if (!found) return notFound(req, res);
  const task = found.task;
  const keys = statuses.map((s) => s.key);
  const index = keys.indexOf(task.status);
  if (task.status === "done") task.status = "review";
  else task.status = keys[index + 1];
  await task.save();
  res.redirect(`/tasks/project/${task.projectId}`);
});

// @desc  작업 삭제
// @route DELETE /tasks/:taskId
const deleteTask = asyncHandler(async (req, res) => {
  const found = await findMyTask(req);
  if (!found) return notFound(req, res);
  await Task.deleteOne({ _id: found.task._id });
  res.redirect(`/tasks/project/${found.task.projectId}`);
});

module.exports = {
  getAllTasks,
  createTask,
  getTask,
  updateTask,
  moveTask,
  deleteTask,
};
