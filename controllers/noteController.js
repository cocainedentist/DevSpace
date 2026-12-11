const asyncHandler = require("express-async-handler");
const Note = require("../models/Note");
const Project = require("../models/Project");
const { loadProjectPage, formatDate, formatDueDate } = require("./projectController");
const hoverLayout = "layouts/hoverLayout";

// 내가 멤버인 프로젝트의 메모 찾기
const findMyNote = async (req) => {
  const note = await Note.findById(req.params.noteId);
  if (!note) return null;
  const project = await Project.findOne({ _id: note.projectId, members: req.userId });
  if (!project) return null;
  return note;
};

// 404 화면
const notFound = (req, res) => {
  res.status(404).render("error", { title: "404", message: "메모를 찾을 수 없습니다.", userName: req.userName });
};

// 우선순위 표시
const priorityMarks = { "": "", low: "!", medium: "!!", high: "!!!" };

// @desc  메모 목록
// @route GET /notes/project/:projectId
const getAllNotes = asyncHandler(async (req, res) => {
  const page = await loadProjectPage(req, req.params.projectId);
  if (page.notFound) {
    return res.status(404).render("error", { title: "404", message: "프로젝트를 찾을 수 없습니다.", userName: req.userName });
  }
  if (!page.project) return res.redirect("/projects");

  const notes = await Note.find({ projectId: String(page.project._id) }).sort({ createdAt: "asc" });

  res.render("notes/index", {
    title: `메모 · ${page.project.name}`,
    userName: req.userName,
    activeMenu: "notes",
    activeTab: "notes",
    myProjects: page.myProjects,
    sharedProjects: page.sharedProjects,
    project: page.project,
    isOwner: page.isOwner,
    members: page.members,
    status: page.status,
    createdDate: page.createdDate,
    updatedDate: page.updatedDate,
    message: null,
    todoNotes: notes.filter((n) => !n.done),
    doneNotes: notes.filter((n) => n.done),
    today: formatDate(new Date()),
    priorityMarks,
  });
});

// @desc  메모 추가
// @route POST /notes
const createNote = asyncHandler(async (req, res) => {
  const { projectId, title } = req.body;
  const project = await Project.findOne({ _id: projectId, members: req.userId });
  if (!project) return notFound(req, res);

  if (title) {
    await Note.create({ projectId, userId: req.userId, title });
  }
  res.redirect(`/notes/project/${projectId}`);
});

// @desc  메모 세부사항
// @route GET /notes/:noteId
const getNote = asyncHandler(async (req, res) => {
  const note = await findMyNote(req);
  if (!note) return notFound(req, res);
  res.render("notes/edit", {
    title: "세부사항",
    note,
    error: null,
    layout: hoverLayout,
    closeHref: `/notes/project/${note.projectId}`,
  });
});

// @desc  메모 수정
// @route PUT /notes/:noteId
const updateNote = asyncHandler(async (req, res) => {
  const note = await findMyNote(req);
  if (!note) return notFound(req, res);

  const { title, content, dueDate, priority } = req.body;
  const due = formatDueDate(dueDate);

  let error = null;
  if (!title) error = "제목을 입력하세요.";
  else if (due === null) error = "존재하지 않는 날짜입니다. 날짜를 다시 확인하세요.";
  if (error) {
    return res.status(400).render("notes/edit", {
      title: "세부사항",
      note: { _id: note._id, projectId: note.projectId, done: note.done, title, content, dueDate, priority },
      error,
      layout: hoverLayout,
      closeHref: `/notes/project/${note.projectId}`,
    });
  }

  note.title = title;
  note.content = content;
  note.dueDate = due;
  note.priority = priority || "";
  await note.save();
  res.redirect(`/notes/project/${note.projectId}`);
});

// @desc  완료 / 미완료 전환
// @route PUT /notes/:noteId/done
const toggleNote = asyncHandler(async (req, res) => {
  const note = await findMyNote(req);
  if (!note) return notFound(req, res);
  note.done = !note.done;
  await note.save();
  res.redirect(`/notes/project/${note.projectId}`);
});

// @desc  메모 삭제
// @route DELETE /notes/:noteId
const deleteNote = asyncHandler(async (req, res) => {
  const note = await findMyNote(req);
  if (!note) return notFound(req, res);
  await Note.deleteOne({ _id: note._id });
  res.redirect(`/notes/project/${note.projectId}`);
});

module.exports = { getAllNotes, createNote, getNote, updateNote, toggleNote, deleteNote };
