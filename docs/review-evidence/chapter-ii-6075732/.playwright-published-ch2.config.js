import config from "./playwright.config.js";
const base=process.env.CHAPTER_SMOKE_BASE;
const proxyServer=process.env.CHAPTER_SMOKE_PROXY;
export default {...config,testMatch:["published-chapter-II-smoke.spec.js","published-chapter-II-offline.spec.js"],webServer:undefined,
use:{...config.use,baseURL:base,storageState:{cookies:[],origins:[{origin:new URL(base).origin,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"}]}]},...(proxyServer?{proxy:{server:proxyServer}}:{})}};
