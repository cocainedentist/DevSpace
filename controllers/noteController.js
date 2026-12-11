/*
  메모 관리
*/

const asyncHandler = require("express-async-handler");
const Note = require("../models/Note");

// @route GET /notes/project/:projectId
const getAllNotes = asyncHandler(async (req, res) => {
  // TODO
  res.status(501).render("todo", {
    title: "메모 관리",
    userName: req.userName,
    activeMenu: "notes",
    route: "GET /notes/project/:projectId",
  });
});

// @route POST /notes
const createNote = asyncHandler(async (req, res) => {
  // TODO
  res.status(501).render("todo", {
    title: "메모 관리",
    userName: req.userName,
    activeMenu: "notes",
    route: "POST /notes",
  });
});

// @route GET /notes/:noteId
const getNote = asyncHandler(async (req, res) => {
  // TODO
  res.status(501).render("todo", {
    title: "메모 관리",
    userName: req.userName,
    activeMenu: "notes",
    route: "GET /notes/:noteId",
  });
});

// @route PUT /notes/:noteId
const updateNote = asyncHandler(async (req, res) => {
  // TODO
  res.status(501).render("todo", {
    title: "메모 관리",
    userName: req.userName,
    activeMenu: "notes",
    route: "PUT /notes/:noteId",
  });
});

// @route DELETE /notes/:noteId
const deleteNote = asyncHandler(async (req, res) => {
  // TODO
  res.status(501).render("todo", {
    title: "메모 관리",
    userName: req.userName,
    activeMenu: "notes",
    route: "DELETE /notes/:noteId",
  });
});

module.exports = { getAllNotes, createNote, getNote, updateNote, deleteNote };
