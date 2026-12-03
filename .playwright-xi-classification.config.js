import config from "./playwright.config.js";
const baseURL="http://127.0.0.1:4367";
export default {...config,workers:1,testDir:"./tests/review",testMatch:"xi-classification.spec.js",timeout:90000,
 projects:[{name:"desktop",use:{viewport:{width:1440,height:1000}}}],
 use:{...config.use,baseURL,storageState:{cookies:[],origins:[{origin:baseURL,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"}]}]}},
 webServer:{command:"python3 -m http.server 4367 --directory .build/site",url:baseURL,reuseExistingServer:false}};
