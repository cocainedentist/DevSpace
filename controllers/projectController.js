const asyncHandler = require("express-async-handler");
const Project = require("../models/Project");
const Task = require("../models/Task");
const User = require("../models/User");
const Snippet = require("../models/Snippet");
const Note = require("../models/Note");
const Link = require("../models/Link");
const File = require("../models/File");
const hoverLayout = "layouts/hoverLayout";

// 로그인한 사용자(req.userId)가 멤버인 프로젝트만 다룬다.
// req.userId, req.userName 은 checkLogin 미들웨어에서 넣어준다.

const DAY = 24 * 60 * 60 * 1000; // 하루 (밀리초)

// 프로젝트 화면(개요, 작업 탭) 공통 데이터
// - 왼쪽 프로젝트 목록, 선택된 프로젝트, 멤버, 작업, 상태
// - 프로젝트가 없으면 project: null, 주소의 프로젝트가 내 것이 아니면 notFound: true
const loadProjectPage = async (req, selectedId) => {
  const projects = await Project.find({ members: req.userId }).sort({
    updatedAt: "desc",
  });

  // 왼쪽 목록: 내가 만든 프로젝트 / 공유받은 프로젝트
  const myProjects = projects.filter((p) => p.userId === req.userId);
  const sharedProjects = projects.filter((p) => p.userId !== req.userId);

  // 선택된 프로젝트 (id가 없으면 가장 최근 프로젝트)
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
  if (project) {
    // 멤버 id 하나씩 사용자 정보 찾기
    for (let i = 0; i < project.members.length; i++) {
      const user = await User.findById(project.members[i]);
      if (user) {
        members.push({
          id: String(user._id),
          name: user.name,
          email: user.email,
        });
      }
    }
    tasks = await Task.find({ projectId: String(project._id) }).sort({
      dueDate: "asc",
    });
    const doneCount = tasks.filter((t) => t.status === "done").length;
    if (tasks.length > 0)
      status = doneCount === tasks.length ? "완료" : "진행 중";
  }

  return {
    myProjects,
    sharedProjects,
    project,
    isOwner: project ? project.userId === req.userId : false,
    members,
    tasks,
    status,
  };
};

// 메인 대시보드(개요) 화면 그리기
// message: 화면 위에 보여줄 안내 문구 (팀원 초대 실패 등), 없으면 null
const renderDashboard = async (req, res, selectedId, message) => {
  const page = await loadProjectPage(req, selectedId);
  if (page.notFound) {
    return res.status(404).render("error", {
      title: "404",
      message: "프로젝트를 찾을 수 없습니다.",
      userName: req.userName,
    });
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

    // 종류별로 최근에 바뀐 순서로 가져오기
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

    // 최근 활동: 종류별로 최근 2개씩
    for (let i = 0; i < snippets.length && i < 2; i++) {
      recent.push({
        type: "코드",
        icon: "fa-solid fa-code",
        title: snippets[i].title,
        href: `/snippets/${snippets[i]._id}`,
        date: snippets[i].updatedAt.toLocaleDateString("ko-KR"),
      });
    }
    for (let i = 0; i < notes.length && i < 2; i++) {
      recent.push({
        type: "메모",
        icon: "fa-regular fa-note-sticky",
        title: notes[i].title,
        href: `/notes/${notes[i]._id}`,
        date: notes[i].updatedAt.toLocaleDateString("ko-KR"),
      });
    }
    for (let i = 0; i < links.length && i < 2; i++) {
      recent.push({
        type: "링크",
        icon: "fa-solid fa-link",
        title: links[i].title,
        href: `/links/${links[i]._id}`,
        date: links[i].updatedAt.toLocaleDateString("ko-KR"),
      });
    }
    for (let i = 0; i < files.length && i < 2; i++) {
      recent.push({
        type: "파일",
        icon: "fa-regular fa-file",
        title: files[i].fileName,
        href: `/files/${files[i]._id}`,
        date: files[i].updatedAt.toLocaleDateString("ko-KR"),
      });
    }

    // 다가오는 마감: 끝나지 않은 작업 중 7일 안에 마감 (지난 것 포함, 최대 6개)
    const soon = tasks.filter(
      (t) =>
        t.status !== "done" &&
        t.dueDate &&
        t.dueDate.getTime() < Date.now() + 7 * DAY,
    );
    for (let i = 0; i < soon.length && i < 6; i++) {
      const t = soon[i];
      const assignee = members.filter((m) => m.id === t.assignee);
      upcoming.push({
        title: t.title,
        due: t.dueDate.toLocaleDateString("ko-KR"),
        overdue: t.dueDate.getTime() + DAY < Date.now(), // 마감일이 지났으면 true
        assignee: assignee.length > 0 ? assignee[0].name : "",
      });
    }

    // 내 할 일: 나에게 배정된, 끝나지 않은 작업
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
    message: message || null,
    counts,
    recent,
    upcoming,
    myTasks,
  });
};

// @desc  메인 대시보드 (가장 최근 프로젝트)
// @route GET /projects
const getAllProjects = asyncHandler(async (req, res) => {
  await renderDashboard(req, res, null, null);
});

// @desc  프로젝트 생성 폼
// @route GET /projects/new
// 다중 프로젝트는 확장 예정: 이미 프로젝트가 있으면 만들 수 없다
const addProjectForm = asyncHandler(async (req, res) => {
  const existing = await Project.findOne({ members: req.userId });
  if (existing) return res.redirect("/projects");
  res.render("projects/form", {
    title: "새 프로젝트",
    project: null,
    userName: req.userName,
    activeMenu: "projects",
  });
});

// @desc  프로젝트 생성
// @route POST /projects
const createProject = asyncHandler(async (req, res) => {
  const existing = await Project.findOne({ members: req.userId });
  if (existing) return res.redirect("/projects"); // 다중 프로젝트는 확장 예정

  const { name, description } = req.body;
  if (!name) {
    return res.status(400).render("projects/form", {
      title: "새 프로젝트",
      project: null,
      userName: req.userName,
      activeMenu: "projects",
    });
  }
  const project = await Project.create({
    userId: req.userId,
    name,
    description,
    members: [req.userId], // 만든 사람도 멤버
  });
  res.redirect(`/projects/${project._id}`);
});

// @desc  메인 대시보드 (선택한 프로젝트)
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
    return res.status(404).render("error", {
      title: "404",
      message: "프로젝트를 찾을 수 없습니다.",
      userName: req.userName,
    });
  }
  res.render("projects/edit", {
    title: "프로젝트 수정",
    project,
    layout: hoverLayout,
    closeHref: `/projects/${project._id}`, // 닫으면 그 프로젝트 대시보드로
  });
});

// @desc  프로젝트 수정
// @route PUT /projects/:projectId
const updateProject = asyncHandler(async (req, res) => {
  const { name, description } = req.body;
  await Project.updateOne(
    { _id: req.params.projectId, members: req.userId },
    { name, description },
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
  const project = await Project.findOne({
    _id: projectId,
    members: req.userId,
  });
  if (!project) {
    return res.status(404).render("error", {
      title: "404",
      message: "프로젝트를 찾을 수 없습니다.",
      userName: req.userName,
    });
  }
  const email = req.body.email.toLowerCase();
  const user = await User.findOne({ email });
  if (!user) {
    return renderDashboard(
      req,
      res,
      projectId,
      "해당 이메일로 가입한 사용자가 없습니다.",
    );
  }
  if (project.members.includes(String(user._id))) {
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
  addMember,
  getAllProjects,
  addProjectForm,
  createProject,
  getProject,
  editProjectForm,
  updateProject,
  deleteProject,
};
