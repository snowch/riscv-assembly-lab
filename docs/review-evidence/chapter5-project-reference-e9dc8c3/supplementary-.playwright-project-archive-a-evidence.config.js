import config from './.playwright-project-reference.config.js';
const baseURL='http://127.0.0.1:4335';
export default {...config,testMatch:'project-archive-a-evidence.spec.js',use:{...config.use,baseURL,storageState:{cookies:[],origins:[{origin:baseURL,localStorage:[{name:'riscv-assembly-lab:runner-intro:1',value:'1'}]}]}},webServer:{command:'python3 -m http.server 4335 --directory .build/site',url:baseURL,reuseExistingServer:true}};
