import config from './playwright.config.js';
const baseURL='http://127.0.0.1:4338';
export default {...config,workers:1,
 use:{...config.use,baseURL,storageState:{cookies:[],origins:[{origin:baseURL,localStorage:[{name:'riscv-assembly-lab:runner-intro:1',value:'1'}]}]}},
 webServer:{command:'python3 -m http.server 4338 --directory site',url:baseURL,reuseExistingServer:false}};
