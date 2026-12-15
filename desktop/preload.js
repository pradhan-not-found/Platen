// Lets the site know it is running inside the desktop app (hides "install", adjusts the title bar).
const { contextBridge } = require("electron");
contextBridge.exposeInMainWorld("platen", { desktop: true, platform: process.platform });
window.addEventListener("DOMContentLoaded", () => {
  document.documentElement.classList.add("is-desktop", `is-${process.platform}`);
});
