import config from "./playwright.config.js";
const baseURL="http://127.0.0.1:4349";
export default {...config,testDir:"./tests/review",testMatch:"mixed-width-reference.spec.js",workers:1,
 use:{...config.use,baseURL,launchOptions:{...config.use.launchOptions,args:["--disable-dev-shm-usage"]},storageState:{cookies:[],origins:[{origin:baseURL,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"}]}]}},
 webServer:{command:"python3 -m http.server 4349 --directory .build/site",url:baseURL,reuseExistingServer:false}};
