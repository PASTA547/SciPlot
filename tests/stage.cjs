const path = require("node:path");
const system = process.platform === "win32" ? "win" : process.platform;
module.exports = path.resolve(
  "dist",
  system + "-" + process.arch,
  system === "darwin" ? "SciPlot Desktop.app/Contents/Resources" : "resources",
);
