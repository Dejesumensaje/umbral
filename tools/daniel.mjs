import fs from 'fs';import {PNG} from 'pngjs';
const img=PNG.sync.read(fs.readFileSync('../refs/piso-1a/daniel.png'));
// portrait x<165, sprite x>=165; skip title strip y<30
function q(x0,x1,k){const px=[];for(let y=32;y<img.height;y++)for(let x=x0;x<x1;x++){const i=(y*img.width+x)*4;const r=img.data[i],g=img.data[i+1],b=img.data[i+2];const l=(0.2126*r+0.7152*g+0.0722*b)/255;if(l>0.06)px.push([r,g,b]);}
 let boxes=[px];while(boxes.length<k){let bi=-1,best=-1,ch=0;boxes.forEach((b,i)=>{if(b.length<2)return;for(let c=0;c<3;c++){let mn=255,mx=0;for(const p of b){mn=Math.min(mn,p[c]);mx=Math.max(mx,p[c]);}const sc=(mx-mn)*Math.sqrt(b.length);if(sc>best){best=sc;bi=i;ch=c}}});const b=boxes[bi];b.sort((a,c)=>a[ch]-c[ch]);const m=b.length>>1;boxes.splice(bi,1,b.slice(0,m),b.slice(m));}
 return boxes.map(b=>{const s=[0,0,0];for(const p of b)for(let c=0;c<3;c++)s[c]+=p[c]/b.length;return '#'+s.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')+` ${(b.length/px.length*100).toFixed(0)}%`});}
console.log('retrato',q(0,170,10).join(' '));console.log('sprite',q(170,255,8).join(' '));
