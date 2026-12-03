import config from "./playwright.config.js";
const baseURL="http://127.0.0.1:4331";
// Local reference package only: generate with --review-baremetal, then build-site.
export default {...config,workers:1,testDir:"./tests/review",testMatch:"baremetal-reference.spec.js",
 projects:[{name:"desktop",use:{viewport:{width:1440,height:1000}}}],
 use:{...config.use,baseURL,storageState:{cookies:[],origins:[{origin:baseURL,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"}]}]}},
 webServer:{command:"python3 -m http.server 4331 --directory .build/site",url:baseURL,reuseExistingServer:false}};
