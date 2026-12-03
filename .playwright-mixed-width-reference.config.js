import config from "./playwright.config.js";
const baseURL="http://127.0.0.1:4349";
export default {...config,testDir:"./tests/browser",testMatch:"mixed-width-reference.spec.js",workers:1,
 use:{...config.use,baseURL,launchOptions:{...config.use.launchOptions,args:["--disable-dev-shm-usage"]},storageState:{cookies:[],origins:[{origin:baseURL,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"}]}]}},
 projects:[
   {...config.projects.find(p=>p.name==="desktop"),name:"desktop",use:{...config.projects.find(p=>p.name==="desktop").use,viewport:{width:1440,height:1000}}},
   {...config.projects.find(p=>p.name==="desktop"),name:"desktop-medium",use:{...config.projects.find(p=>p.name==="desktop").use,viewport:{width:1024,height:900}}},
   {...config.projects.find(p=>p.name==="desktop"),name:"tablet",use:{...config.projects.find(p=>p.name==="desktop").use,viewport:{width:768,height:1024}}},
   {...config.projects.find(p=>p.name==="phone"),name:"phone",use:{...config.projects.find(p=>p.name==="phone").use,viewport:{width:360,height:800}}}
 ],
 webServer:{command:"python3 -m http.server 4349 --directory .build/site",url:baseURL,reuseExistingServer:false}};
