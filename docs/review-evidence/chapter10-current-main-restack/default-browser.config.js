import config from "./playwright.config.js";
const baseURL="http://127.0.0.1:4691";
export default {...config,use:{...config.use,baseURL,storageState:{cookies:[],origins:[{origin:baseURL,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"}]}]}},webServer:undefined,outputDir:"/dev/shm/ch10-restack-results",workers:1};
