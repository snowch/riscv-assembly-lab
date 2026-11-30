import {defineConfig} from "@playwright/test";
export default defineConfig({testDir:"../tests/browser",timeout:120000,workers:2,use:{baseURL:"http://127.0.0.1:4294",headless:true,launchOptions:{executablePath:"/usr/bin/chromium"},storageState:{cookies:[],origins:[{origin:"http://127.0.0.1:4294",localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"}]}]}},projects:[{name:"desktop"}]});
