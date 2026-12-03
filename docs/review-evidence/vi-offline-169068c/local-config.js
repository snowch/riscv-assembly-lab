import config from "./playwright.config.js";
export default {...config,testDir:"./tests/review",testMatch:["chapter6-offline-reference.spec.js"],workers:1,webServer:undefined};
