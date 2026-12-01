import config from "./playwright.config.js";
export default {
 ...config,
 testMatch: "published-chapter-I-smoke.spec.js",
 webServer: undefined,
 use: {...config.use, baseURL: process.env.CHAPTER_SMOKE_BASE},
};
