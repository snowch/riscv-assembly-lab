import config from './playwright.config.js';
const baseURL='http://127.0.0.1:4334';
export default {...config,testMatch:['hello-drafts.spec.js','addition.spec.js','editor-workbench.spec.js'],
use:{...config.use,baseURL,storageState:{cookies:[],origins:[{origin:baseURL,localStorage:[{name:'riscv-assembly-lab:runner-intro:1',value:'1'}]}]}},
webServer:{command:'python3 -m http.server 4334 --directory .build/site',url:baseURL,reuseExistingServer:true}};
