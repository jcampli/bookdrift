const http = require("node:http");

function isCover(res) {
  const url = res.req && res.req.url ? String(res.req.url) : "";
  return url.startsWith("/api/cover");
}

function cleanVary(name, value) {
  if (String(name).toLowerCase() !== "vary") return value;
  return "Accept-Encoding";
}

const setHeader = http.ServerResponse.prototype.setHeader;
http.ServerResponse.prototype.setHeader = function setCoverHeader(name, value) {
  if (isCover(this) && String(name).toLowerCase() === "set-cookie") return this;
  return setHeader.call(this, name, isCover(this) ? cleanVary(name, value) : value);
};

const appendHeader = http.ServerResponse.prototype.appendHeader;
if (appendHeader) {
  http.ServerResponse.prototype.appendHeader = function appendCoverHeader(name, value) {
    if (isCover(this) && String(name).toLowerCase() === "vary") {
      return setHeader.call(this, "Vary", "Accept-Encoding");
    }
    return appendHeader.call(this, name, value);
  };
}
