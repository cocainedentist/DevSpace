const asyncHandler = require("express-async-handler");

// 담당: 이동현, 최서진

// @route POST /ai/classify
const classify = asyncHandler(async (req, res) => {
  // TODO
  res.status(501).render("todo", { title: "AI", userName: req.userName, activeMenu: "ai", route: "POST /ai/classify" });
});

// @route POST /ai/summary
const summary = asyncHandler(async (req, res) => {
  // TODO
  res.status(501).render("todo", { title: "AI", userName: req.userName, activeMenu: "ai", route: "POST /ai/summary" });
});

module.exports = { classify, summary };
