const asyncHandler = require("express-async-handler");

// 담당: 이동현

// @route POST /search
const search = asyncHandler(async (req, res) => {
  // TODO
  res.status(501).render("todo", { title: "전체 검색", userName: req.userName, activeMenu: "search", route: "POST /search?q=" });
});

module.exports = { search };
