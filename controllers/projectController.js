const asyncHandler = require("express-async-handler");
const Project = require("../models/Project");
const Task = require("../models/Task");
const User = require("../models/User");

// 로그인한 사용자(req.userId)가 멤버인 프로젝트만 다룬다.
// req.userId 는 checkLogin 미들웨어에서 넣어준다.

// 보드 컬럼 (Task 모델의 status 값과 같음)
const columns = [
  { key: "todo", label: "To do" },
  { key: "in-progress", label: "In Progress" },
  { key: "review", label: "Need Review" },
  { key: "done", label: "Done" },
];
const dayNames = ["일", "월", "화", "수", "목", "금", "토"];

// 시간대별 인사말
const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "좋은 아침이에요";
  if (hour < 18) return "좋은 오후예요";
  return "좋은 저녁이에요";
};

// 같은 날짜인지 비교
const isSameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

// 메인 대시보드 화면 그리기 (선택된 프로젝트 기준)
const renderDashboard = async (req, res, selectedId) => {
  const projects = await Project.find({ members: req.userId }).sort({ updatedAt: "desc" });

  // 왼쪽 목록: 내가 만든 프로젝트 / 공유받은 프로젝트
  const myProjects = projects.filter((p) => String(p.userId) === req.userId);
  const sharedProjects = projects.filter((p) => String(p.userId) !== req.userId);

  // 선택된 프로젝트 (주소에 id가 없으면 가장 최근 프로젝트)
  let project = null;
  if (selectedId) {
    project = projects.find((p) => String(p._id) === selectedId);
    if (!project) {
      return res.status(404).render("error", { title: "404", message: "프로젝트를 찾을 수 없습니다." });
    }
  } else if (projects.length > 0) {
    project = projects[0];
  }

  let tasks = [];
  let members = [];
  if (project) {
    tasks = await Task.find({ projectId: project._id }).sort({ dueDate: "asc" });
    members = await User.find({ _id: project.members }).select("name");
  }

  // 통계
  const now = new Date();
  const weekLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const doneCount = tasks.filter((t) => t.status === "done").length;
  const stats = {
    total: tasks.length,
    members: members.length,
    percent: tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0,
    upcoming: tasks.filter((t) => t.status !== "done" && t.dueDate && t.dueDate >= now && t.dueDate <= weekLater).length,
  };
  // 상태별 작업 수 (막대 길이는 가장 많은 상태를 100%로)
  const statusCounts = columns.map((c) => ({
    label: c.label,
    count: tasks.filter((t) => t.status === c.key).length,
  }));
  let maxCount = 1;
  statusCounts.forEach((s) => {
    if (s.count > maxCount) maxCount = s.count;
  });
  statusCounts.forEach((s) => {
    s.width = Math.round((s.count / maxCount) * 100);
  });

  // 프로젝트 상태 배지
  let status = "시작 전";
  if (tasks.length > 0) status = doneCount === tasks.length ? "완료" : "진행 중";

  // 주간 캘린더 (?week=-1, 1 로 이전/다음 주 이동)
  const week = parseInt(req.query.week) || 0;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7) + week * 7);
  const days = [];
  for (let i = 0; i < 7; i++) {
    const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    days.push({
      date,
      label: dayNames[date.getDay()],
      isToday: isSameDay(date, now),
      tasks: tasks.filter((t) => t.dueDate && isSameDay(t.dueDate, date)),
    });
  }

  res.render("projects/dashboard", {
    title: project ? project.name : "대시보드",
    greeting: getGreeting(),
    myProjects,
    sharedProjects,
    project,
    isOwner: project ? String(project.userId) === req.userId : false,
    members,
    tasks,
    columns,
    stats,
    statusCounts,
    status,
    week,
    days,
  });
};

// @desc  메인 대시보드 (가장 최근 프로젝트)
// @route GET /projects
const getAllProjects = asyncHandler(async (req, res) => {
  await renderDashboard(req, res, null);
});

// @desc  프로젝트 생성 폼
// @route GET /projects/new
const addProjectForm = (req, res) => {
  res.render("projects/form", { title: "새 프로젝트", project: null, greeting: getGreeting() });
};

// @desc  프로젝트 생성
// @route POST /projects
const createProject = asyncHandler(async (req, res) => {
  const { name, description } = req.body;
  if (!name) {
    return res.status(400).render("projects/form", { title: "새 프로젝트", project: null });
  }
  const project = await Project.create({
    userId: req.userId,
    name,
    description,
    members: [req.userId],
  });
  res.redirect(`/projects/${project._id}`);
});

// @desc  메인 대시보드 (선택한 프로젝트)
// @route GET /projects/:projectId
const getProject = asyncHandler(async (req, res) => {
  await renderDashboard(req, res, req.params.projectId);
});

// @desc  프로젝트 수정 폼
// @route GET /projects/:projectId/edit
const editProjectForm = asyncHandler(async (req, res) => {
  const project = await Project.findOne({ _id: req.params.projectId, members: req.userId });
  if (!project) {
    return res.status(404).render("error", { title: "404", message: "프로젝트를 찾을 수 없습니다." });
  }
  res.render("projects/form", { title: "프로젝트 수정", project });
});

// @desc  프로젝트 수정
// @route PUT /projects/:projectId
const updateProject = asyncHandler(async (req, res) => {
  const { name, description } = req.body;
  await Project.updateOne(
    { _id: req.params.projectId, members: req.userId },
    { name, description }
  );
  res.redirect(`/projects/${req.params.projectId}`);
});

// @desc  프로젝트 삭제
// @route DELETE /projects/:projectId
const deleteProject = asyncHandler(async (req, res) => {
  // TODO: 하위 데이터(snippets, notes, tasks, links, files)도 함께 삭제
  await Project.deleteOne({ _id: req.params.projectId, userId: req.userId }); // 만든 사람만 삭제 가능
  res.redirect("/projects");
});

module.exports = {
  getAllProjects,
  addProjectForm,
  createProject,
  getProject,
  editProjectForm,
  updateProject,
  deleteProject,
};
