import config from "./playwright.config.js";
const baseURL="http://127.0.0.1:4331";
// Local positive 12.6 reference only: node tools/build-course.js --review-trap.
export default {...config,workers:1,testDir:"./tests/review",testMatch:"trap-reference.spec.js",
 projects:[{name:"desktop",use:{viewport:{width:1440,height:1000}}}],
 use:{...config.use,baseURL,storageState:{cookies:[],origins:[{origin:baseURL,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"}]}]}},
 webServer:{command:"python3 -m http.server 4331 --directory site",url:baseURL,reuseExistingServer:false}};
