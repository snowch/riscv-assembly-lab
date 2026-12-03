import config from "./playwright.config.js";
const baseURL="http://127.0.0.1:4330";
export default {...config,testDir:"./tests/review",testMatch:["chapter6-artifact-reference.spec.js"],workers:1,
use:{...config.use,baseURL,storageState:{cookies:[],origins:[{origin:baseURL,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"}]}]}},
webServer:{command:"python3 -m http.server 4330 --directory site",url:baseURL,reuseExistingServer:false}};
