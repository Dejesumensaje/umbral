import fs from 'fs';import {PNG} from 'pngjs';
for(const p of ['piso-1a','piso-1b','piso-3','piso-4','piso-5']){const im=PNG.sync.read(fs.readFileSync(`../refs/${p}/nivel.png`));const {width:W,height:H,data:d}=im;let tot=0,ge5=0;
for(let y=0;y<H;y++){let run=1;for(let x=1;x<W;x++){const i=(y*W+x)*4,j=i-4;const df=Math.abs(d[i]-d[j])+Math.abs(d[i+1]-d[j+1])+Math.abs(d[i+2]-d[j+2]);if(df>40){tot++;if(run>=5)ge5++;run=1}else run++;}}
console.log(p,(ge5/tot*100).toFixed(1));}
