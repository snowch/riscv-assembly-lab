import config from "./playwright.config.js";
const proxyServer = process.env.CHAPTER_SMOKE_PROXY;

export default {
 ...config,
 testMatch: ["published-chapter-I-smoke.spec.js", "published-hello-viewport.spec.js"],
 webServer: undefined,
 use: {
   ...config.use,
   baseURL: process.env.CHAPTER_SMOKE_BASE,
   ...(proxyServer ? {proxy: {server: proxyServer}} : {}),
 },
};
