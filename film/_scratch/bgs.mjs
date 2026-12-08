import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
const d='C:/wamp64/www/animasi2d/backend/database/library/svg/bg_school/'
const names=['bg_school_yard','bg_school_class','bg_school_lab','bg_school_library','bg_school_canteen','bg_school_field']
const html='<body style="margin:0;display:grid;grid-template-columns:repeat(3,640px)">'+names.map(n=>`<img width=640 height=360 src="file:///${d}${n}.svg">`).join('')
fs.writeFileSync('C:/wamp64/www/animasi2d/film/_scratch/bgs.html',html)
const b=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--allow-file-access-from-files']})
const p=await b.newPage();await p.setViewport({width:1920,height:720})
await p.goto('file:///C:/wamp64/www/animasi2d/film/_scratch/bgs.html');await new Promise(r=>setTimeout(r,800))
await p.screenshot({path:'C:/wamp64/www/animasi2d/film/_scratch/bgs.png'});await b.close()
