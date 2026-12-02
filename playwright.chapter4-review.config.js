import config from './playwright.config.js';
const baseURL='http://127.0.0.1:4338';
export default {...config,testDir:'./tests/browser',testMatch:['chapter4-integrated.spec.js','ldst-reference.spec.js'],
  use:{...config.use,baseURL,storageState:{cookies:[],origins:[{origin:baseURL,localStorage:[{name:'riscv-assembly-lab:runner-intro:1',value:'1'}]}]}},
  webServer:{command:'python3 -m http.server 4338 --directory .build/site',url:baseURL,reuseExistingServer:true}};
