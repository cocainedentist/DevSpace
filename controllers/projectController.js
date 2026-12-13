/*
  프로젝트 관리
*/

const asyncHandler = require("express-async-handler");
const Project = require("../models/Project");
const Task = require("../models/Task");
const User = require("../models/User");
const Snippet = require("../models/Snippet");
const Note = require("../models/Note");
const Link = require("../models/Link");
const File = require("../models/File");
const hoverLayout = "layouts/hoverLayout";

// 하루 (ms)
const DAY = 24 * 60 * 60 * 1000;

// 작업 상태
const statuses = [
  { key: "todo", label: "To do" },
  { key: "in-progress", label: "In Progress" },
  { key: "review", label: "Need Review" }, 
  { key: "done", label: "Done" },
];

// 숫자 두 자리로 맞추기
const twoDigits = (n) => (n < 10 ? "0" + n : String(n));

// 날짜 형식 yyyy.mm.dd으로 변환
const formatDate = (date) => {
  const parts = date.toLocaleDateString("ko-KR").split(". ");
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  return `${parts[0]}.${twoDigits(month)}.${twoDigits(day)}`;
};

// 기한 입력 검사 (없는 날짜면 null)
const formatDueDate = (input) => {
  if (!input) return "";
  const parts = input.split(".");
  if (parts.length !== 3) return null;

  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (isNaN(year) || isNaN(month) || isNaN(day)) return null;

  // 달마다 마지막 날짜
  const lastDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if ((year % 4 === 0 && year % 100 !== 0) || year % 400 === 0) {
    lastDays[1] = 29;
  }
  if (year < 1000 || month < 1 || month > 12) return null;
  if (day < 1 || day > lastDays[month - 1]) return null;

  return `${year}.${twoDigits(month)}.${twoDigits(day)}`;
};

// 프로젝트 멤버 목록
const loadMembers = async (project) => {
  const members = [];
  for (let i = 0; i < project.members.length; i++) {
    const user = await User.findById(project.members[i]);
    if (user) {
      members.push({ id: String(user._id), name: user.name, email: user.email });
    }
  }
  return members;
};

// 404
const notFound = (req, res) => {
  res.status(404).render("error", {
    title: "404",
    message: "프로젝트를 찾을 수 없습니다.",
    userName: req.userName,
  });
};

// 프로젝트 화면 공통 데이터
const loadProjectPage = async (req, selectedId) => {
  const projects = await Project.find({ members: req.userId }).sort({
    updatedAt: "desc",
  });

  // 내 프로젝트 / 공유받은 프로젝트
  const myProjects = projects.filter((p) => p.userId === req.userId);
  const sharedProjects = projects.filter((p) => p.userId !== req.userId);

  // 선택된 프로젝트
  let project = null;
  if (selectedId) {
    const found = projects.filter((p) => String(p._id) === selectedId);
    if (found.length === 0) return { notFound: true };
    project = found[0];
  } else if (projects.length > 0) {
    project = projects[0];
  }

  let members = [];
  let tasks = [];
  let status = "시작 전";
  let summary = null;
  if (project) {
    //맴버 정보
    members = await loadMembers(project);
    tasks = await Task.find({ projectId: String(project._id) }).sort({
      dueDate: "asc",
    });
    const doneCount = tasks.filter((t) => t.status === "done").length;
    if (tasks.length > 0)
      status = doneCount === tasks.length ? "완료" : "진행 중";

    // 왼쪽 요약
    const projectId = String(project._id);
    summary = {
      tasks: tasks.length,
      tasksDone: doneCount,
      snippets: (await Snippet.find({ projectId })).length,
      notes: (await Note.find({ projectId })).length,
      links: (await Link.find({ projectId })).length,
      files: (await File.find({ projectId })).length,
    };
  }

  return {
    myProjects,
    sharedProjects,
    project,
    isOwner: project ? project.userId === req.userId : false,
    members,
    tasks,
    status,
    summary,
    createdDate: project ? formatDate(project.createdAt) : "",
    updatedDate: project ? formatDate(project.updatedAt) : "",
  };
};

// 대시보드 화면
const renderDashboard = async (req, res, selectedId, message) => {
  const page = await loadProjectPage(req, selectedId);
  if (page.notFound) {
    return notFound(req, res);;
  }
  const project = page.project;
  const members = page.members;
  const tasks = page.tasks;

  let counts = {
    tasks: 0,
    done: 0,
    percent: 0,
    snippets: 0,
    notes: 0,
    links: 0,
    files: 0,
  };
  let recent = [];
  let upcoming = [];
  let myTasks = [];

  if (project) {
    const projectId = String(project._id);

    const snippets = await Snippet.find({ projectId }).sort({
      updatedAt: "desc",
    });
    const notes = await Note.find({ projectId }).sort({ updatedAt: "desc" });
    const links = await Link.find({ projectId }).sort({ updatedAt: "desc" });
    const files = await File.find({ projectId }).sort({ updatedAt: "desc" });

    // 기능별 개수
    const doneCount = tasks.filter((t) => t.status === "done").length;
    counts = {
      tasks: tasks.length,
      done: doneCount,
      percent:
        tasks.length > 0 ? Math.floor((doneCount / tasks.length) * 100) : 0,
      snippets: snippets.length,
      notes: notes.length,
      links: links.length,
      files: files.length,
    };

    // 최근 활동
    for (let i = 0; i < snippets.length && i < 2; i++) {
      recent.push({
        type: "코드",
        icon: "fa-solid fa-code",
        title: snippets[i].title,
        href: `/snippets/${snippets[i]._id}`,
        date: formatDate(snippets[i].updatedAt),
        time: snippets[i].updatedAt,
      });
    }
    for (let i = 0; i < notes.length && i < 2; i++) {
      recent.push({
        type: "메모",
        icon: "fa-regular fa-note-sticky",
        title: notes[i].title,
        href: `/notes/${notes[i]._id}`,
        date: formatDate(notes[i].updatedAt),
        time: notes[i].updatedAt,
      });
    }
    for (let i = 0; i < links.length && i < 2; i++) {
      recent.push({
        type: "링크",
        icon: "fa-solid fa-link",
        title: links[i].title,
        href: `/links/${links[i]._id}`,
        date: formatDate(links[i].updatedAt),
        time: links[i].updatedAt,
      });
    }
    for (let i = 0; i < files.length && i < 2; i++) {
      recent.push({
        type: "파일",
        icon: "fa-regular fa-file",
        title: files[i].fileName,
        href: `/files/${files[i]._id}`,
        date: formatDate(files[i].updatedAt),
        time: files[i].updatedAt,
      });
    }
    recent.sort((a, b) => b.time - a.time);

    // 다가오는 마감 (7일 이내)
    const today = formatDate(new Date());
    const weekLater = formatDate(new Date(Date.now() + 7 * DAY));
    const soon = tasks.filter(
      (t) => t.status !== "done" && t.dueDate && t.dueDate <= weekLater,
    );
    for (let i = 0; i < soon.length && i < 6; i++) {
      const t = soon[i];
      const assignee = members.filter((m) => m.id === t.assignee);
      upcoming.push({
        title: t.title,
        due: t.dueDate,
        overdue: t.dueDate < today,
        assignee: assignee.length > 0 ? assignee[0].name : "",
      });
    }

    // 내 할 일
    myTasks = tasks.filter(
      (t) => t.assignee === req.userId && t.status !== "done",
    );
  }

  res.render("projects/dashboard", {
    title: project ? project.name : "대시보드",
    userName: req.userName,
    activeMenu: "projects",
    activeTab: "overview",
    myProjects: page.myProjects,
    sharedProjects: page.sharedProjects,
    project,
    isOwner: page.isOwner,
    members,
    status: page.status,
    summary: page.summary,
    createdDate: page.createdDate,
    updatedDate: page.updatedDate,
    message: message || null,
    counts,
    recent,
    upcoming,
    myTasks,
    statuses,
  });
};

// @desc  대시보드
// @route GET /projects
const getAllProjects = asyncHandler(async (req, res) => {
  await renderDashboard(req, res, null, null);
});

// @desc  프로젝트 생성 폼
// @route GET /projects/new
const addProjectForm = asyncHandler(async (req, res) => {
  const existing = await Project.findOne({ members: req.userId });
  if (existing) return res.redirect("/projects");
  res.render("projects/form", {
    title: "새 프로젝트",
    error: null,
    input: { name: "", description: "", dueDate: "" },
    layout: hoverLayout,
    closeHref: "/projects",
  });
});

// @desc  프로젝트 생성
// @route POST /projects
const createProject = asyncHandler(async (req, res) => {
  const existing = await Project.findOne({ members: req.userId });
  if (existing) return res.redirect("/projects");

  const { name, description, dueDate } = req.body;
  const due = formatDueDate(dueDate);

  let error = null;
  // error
  if (!name) error = "프로젝트 이름을 입력하세요.";
  else if (due === null)
    error = "존재하지 않는 날짜입니다. 기한을 다시 확인하세요.";
  if (error) {
    return res.status(400).render("projects/form", {
      title: "새 프로젝트",
      error,
      input: { name, description, dueDate },
      layout: hoverLayout,
      closeHref: "/projects",
    });
  }

  const project = await Project.create({
    userId: req.userId,
    name,
    description,
    dueDate: due,
    members: [req.userId],
  });
  res.redirect(`/projects/${project._id}`);
});

// @desc  선택한 프로젝트 대시보드
// @route GET /projects/:projectId
const getProject = asyncHandler(async (req, res) => {
  await renderDashboard(req, res, req.params.projectId, null);
});

// @desc  프로젝트 수정 폼
// @route GET /projects/:projectId/edit
const editProjectForm = asyncHandler(async (req, res) => {
  const project = await Project.findOne({
    _id: req.params.projectId,
    members: req.userId,
  });
  if (!project) {
    // error
    return notFound(req, res);
  }
  res.render("projects/edit", {
    title: "프로젝트 수정",
    project,
    error: null,
    layout: hoverLayout,
    closeHref: `/projects/${project._id}`,
  });
});

// @desc  프로젝트 수정
// @route PUT /projects/:projectId
const updateProject = asyncHandler(async (req, res) => {
  const { name, description, dueDate } = req.body;
  const due = formatDueDate(dueDate);
  if (due === null) {
    // error
    return res.status(400).render("projects/edit", {
      title: "프로젝트 수정",
      project: { _id: req.params.projectId, name, description, dueDate },
      error: "존재하지 않는 날짜입니다. 기한을 다시 확인하세요.",
      layout: hoverLayout,
      closeHref: `/projects/${req.params.projectId}`,
    });
  }
  await Project.updateOne(
    { _id: req.params.projectId, members: req.userId },
    { name, description, dueDate: due },
  );
  res.redirect(`/projects/${req.params.projectId}`);
});

// @desc  프로젝트 삭제
// @route DELETE /projects/:projectId
const deleteProject = asyncHandler(async (req, res) => {
  await Project.deleteOne({ _id: req.params.projectId, userId: req.userId });
  res.redirect("/projects");
});

// @desc  팀원 초대
// @route POST /projects/:projectId/members
const addMember = asyncHandler(async (req, res) => {
  const projectId = req.params.projectId;
  const project = await Project.findOne({
    _id: projectId,
    members: req.userId,
  });
  if (!project) {
    // error - no project
    return notFound(req, res);
  }
  const email = req.body.email.toLowerCase();
  const user = await User.findOne({ email });
  if (!user) {
    // error - no user
    return renderDashboard(
      req,
      res,
      projectId,
      "해당 이메일로 가입한 사용자가 없습니다.",
    );
  }
  if (project.members.includes(String(user._id))) {
    // error - already member
    return renderDashboard(
      req,
      res,
      projectId,
      "이미 이 프로젝트의 멤버입니다.",
    );
  }
  project.members.push(String(user._id));
  await project.save();
  res.redirect(`/projects/${projectId}`);
});

module.exports = {
  loadProjectPage,
  formatDate,
  formatDueDate,
  addMember,
  getAllProjects,
  addProjectForm,
  createProject,
  getProject,
  editProjectForm,
  updateProject,
  deleteProject,
  statuses,
  loadMembers,
};
