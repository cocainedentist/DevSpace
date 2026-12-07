const asyncHandler = require("express-async-handler");
const Project = require("../models/Project");
const Task = require("../models/Task");
const User = require("../models/User");
const Snippet = require("../models/Snippet");
const Note = require("../models/Note");
const Link = require("../models/Link");
const File = require("../models/File");

// 로그인한 사용자(req.userId)가 멤버인 프로젝트만 다룬다.
// req.userId 는 checkLogin 미들웨어에서 넣어준다.

// 시간대별 인사말
const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "좋은 아침이에요";
  if (hour < 18) return "좋은 오후예요";
  return "좋은 저녁이에요";
};

// "3시간 전" 같은 상대 시간
const timeAgo = (date) => {
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return "방금";
  if (minutes < 60) return `${minutes}분 전`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)}시간 전`;
  if (minutes < 60 * 24 * 7) return `${Math.floor(minutes / 60 / 24)}일 전`;
  return date.toLocaleDateString("ko-KR");
};

// 초대 결과 안내 문구 (?invite=ok 등)
const inviteMessages = {
  ok: "팀원을 초대했습니다.",
  notfound: "해당 이메일로 가입한 사용자가 없습니다.",
  already: "이미 이 프로젝트의 멤버입니다.",
};

// 프로젝트 화면(개요, 작업 탭) 공통 데이터
// - 왼쪽 프로젝트 목록, 선택된 프로젝트, 멤버, 작업, 상태
// - 프로젝트가 없으면 project: null, 주소의 프로젝트가 내 것이 아니면 notFound: true
const loadProjectPage = async (req, selectedId) => {
  const projects = await Project.find({ members: req.userId }).sort({ updatedAt: "desc" });

  // 왼쪽 목록: 내가 만든 프로젝트 / 공유받은 프로젝트
  const myProjects = projects.filter((p) => String(p.userId) === req.userId);
  const sharedProjects = projects.filter((p) => String(p.userId) !== req.userId);

  // 선택된 프로젝트 (id가 없으면 가장 최근 프로젝트)
  let project = null;
  if (selectedId) {
    project = projects.find((p) => String(p._id) === selectedId);
    if (!project) return { notFound: true };
  } else if (projects.length > 0) {
    project = projects[0];
  }

  let members = [];
  let tasks = [];
  let status = "시작 전";
  if (project) {
    members = await User.find({ _id: project.members }).select("name email");
    tasks = await Task.find({ projectId: project._id }).sort({ dueDate: "asc" });
    const doneCount = tasks.filter((t) => t.status === "done").length;
    if (tasks.length > 0) status = doneCount === tasks.length ? "완료" : "진행 중";
  }

  return {
    greeting: getGreeting(),
    myProjects,
    sharedProjects,
    project,
    isOwner: project ? String(project.userId) === req.userId : false,
    members,
    tasks,
    status,
    inviteMessage: inviteMessages[req.query.invite] || null,
  };
};

// 메인 대시보드(개요) 화면 그리기
const renderDashboard = async (req, res, selectedId) => {
  const page = await loadProjectPage(req, selectedId);
  if (page.notFound) {
    return res.status(404).render("error", { title: "404", message: "프로젝트를 찾을 수 없습니다." });
  }
  const { project, members, tasks } = page;

  let counts = { tasks: 0, done: 0, percent: 0, snippets: 0, notes: 0, links: 0, files: 0 };
  let recent = [];
  let upcoming = [];
  let myTasks = [];

  if (project) {
    const projectId = project._id;

    // 기능별 개수
    const doneCount = tasks.filter((t) => t.status === "done").length;
    counts = {
      tasks: tasks.length,
      done: doneCount,
      percent: tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0,
      snippets: await Snippet.countDocuments({ projectId }),
      notes: await Note.countDocuments({ projectId }),
      links: await Link.countDocuments({ projectId }),
      files: await File.countDocuments({ projectId }),
    };

    // 최근 활동: 코드·메모·링크·파일 중 최근에 바뀐 것 6개
    const snippets = await Snippet.find({ projectId }).sort({ updatedAt: "desc" }).limit(6);
    const notes = await Note.find({ projectId }).sort({ updatedAt: "desc" }).limit(6);
    const links = await Link.find({ projectId }).sort({ updatedAt: "desc" }).limit(6);
    const files = await File.find({ projectId }).sort({ updatedAt: "desc" }).limit(6);
    snippets.forEach((s) => recent.push({ type: "코드", icon: "fa-solid fa-code", title: s.title, href: `/snippets/${s._id}`, date: s.updatedAt }));
    notes.forEach((n) => recent.push({ type: "메모", icon: "fa-regular fa-note-sticky", title: n.title, href: `/notes/${n._id}`, date: n.updatedAt }));
    links.forEach((l) => recent.push({ type: "링크", icon: "fa-solid fa-link", title: l.title, href: `/links/${l._id}`, date: l.updatedAt }));
    files.forEach((f) => recent.push({ type: "파일", icon: "fa-regular fa-file", title: f.fileName, href: `/files/${f._id}`, date: f.updatedAt }));
    recent.sort((a, b) => b.date - a.date);
    recent = recent.slice(0, 6);
    recent.forEach((r) => {
      r.time = timeAgo(r.date);
    });

    // 다가오는 마감: 끝나지 않은 작업 중 7일 안에 마감 (지난 것 포함)
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekLater = new Date(today.getTime() + 8 * 24 * 60 * 60 * 1000);
    upcoming = tasks
      .filter((t) => t.status !== "done" && t.dueDate && t.dueDate < weekLater)
      .slice(0, 6)
      .map((t) => {
        const assignee = members.find((m) => String(m._id) === String(t.assignee));
        return {
          title: t.title,
          due: `${t.dueDate.getMonth() + 1}/${t.dueDate.getDate()}`,
          overdue: t.dueDate < today,
          assignee: assignee ? assignee.name : "",
        };
      });

    // 내 할 일: 나에게 배정된, 끝나지 않은 작업
    myTasks = tasks.filter((t) => String(t.assignee) === req.userId && t.status !== "done").slice(0, 5);
  }

  res.render("projects/dashboard", {
    greeting: page.greeting,
    myProjects: page.myProjects,
    sharedProjects: page.sharedProjects,
    project,
    isOwner: page.isOwner,
    members,
    status: page.status,
    inviteMessage: page.inviteMessage,
    title: project ? project.name : "대시보드",
    activeTab: "overview",
    counts,
    recent,
    upcoming,
    myTasks,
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

// @desc  팀원 초대 (이메일로 가입한 사용자를 멤버로 추가)
// @route POST /projects/:projectId/members
const addMember = asyncHandler(async (req, res) => {
  const projectId = req.params.projectId;
  const project = await Project.findOne({ _id: projectId, members: req.userId });
  if (!project) {
    return res.status(404).render("error", { title: "404", message: "프로젝트를 찾을 수 없습니다." });
  }
  const email = (req.body.email || "").toLowerCase();
  const user = await User.findOne({ email });
  if (!user) {
    return res.redirect(`/projects/${projectId}?invite=notfound`);
  }
  const already = project.members.some((m) => String(m) === String(user._id));
  if (already) {
    return res.redirect(`/projects/${projectId}?invite=already`);
  }
  project.members.push(user._id);
  await project.save();
  res.redirect(`/projects/${projectId}?invite=ok`);
});

module.exports = {
  loadProjectPage,
  addMember,
  getAllProjects,
  addProjectForm,
  createProject,
  getProject,
  editProjectForm,
  updateProject,
  deleteProject,
};
