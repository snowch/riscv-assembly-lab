import config from "./.playwright-mixed-width-reference.config.js";
const baseURL="http://127.0.0.1:4359";
export default {...config,testMatch:"chapter9-external-reference.spec.js",
 use:{...config.use,baseURL,storageState:{cookies:[],origins:[{origin:baseURL,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"}]}]}},
 webServer:{command:"python3 -m http.server 4359 --directory .build/site",url:baseURL,reuseExistingServer:false}};
