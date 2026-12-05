import fs from 'fs'; import {PNG} from 'pngjs';
const base='../refs';
const load=p=>PNG.sync.read(fs.readFileSync(p));
const hex=(r,g,b)=>'#'+[r,g,b].map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
const luma=(r,g,b)=>(0.2126*r+0.7152*g+0.0722*b)/255;
const cfg={
 'piso-1a':{rows:['Estructura / Entorno','Iluminación','Corporativo / Oficina','Señalización / Riesgo'],ry:[40,65,89,112],cx:[156,184,212,240,269]},
 'piso-1b':{rows:['Estructura / Entorno','Iluminación','Corporativo / Oficina','Señalización / Riesgo'],ry:[40,65,89,112],cx:[156,184,212,240,269]},
 'piso-3':{rows:['Estructura / Hormigón','Maquinaria / Tuberías','Agua / Humedad','Señalización / Riesgo'],ry:[40,64,88,112],cx:[156,184,212,240,269]},
 'piso-4':{rows:['Estructura / Concreto','Fuego / Calor','Hollín / Quemado','Escombros / Daño','Señalización / Peligro'],ry:[40,62,84,106,128],cx:[157,185,213,242,270]},
 'piso-5':{rows:['Hormigón / Asfalto','Metal / Técnico','Luz / Advertencia','Noche / Cielo','Narrativo / Ana'],ry:[36,59,80,102,124],cx:[160,188,216,244,274]},
};
function medianCut(px,k){ // px: array of [r,g,b]
  let boxes=[px];
  while(boxes.length<k){
    let bi=-1,best=-1,ch=0;
    boxes.forEach((b,i)=>{ if(b.length<2)return;
      for(let c=0;c<3;c++){let mn=255,mx=0;for(const p of b){if(p[c]<mn)mn=p[c];if(p[c]>mx)mx=p[c];}
        const sc=(mx-mn)*Math.sqrt(b.length); if(sc>best){best=sc;bi=i;ch=c;}}});
    if(bi<0)break; const b=boxes[bi]; b.sort((a,c)=>a[ch]-c[ch]); const m=b.length>>1;
    boxes.splice(bi,1,b.slice(0,m),b.slice(m));
  }
  return boxes.map(b=>{const s=[0,0,0];for(const p of b)for(let c=0;c<3;c++)s[c]+=p[c];return {n:b.length,c:s.map(v=>v/b.length)}});
}
function autocorr(prof,lo,hi){ const n=prof.length,mean=prof.reduce((a,b)=>a+b,0)/n; const d=prof.map(v=>v-mean);
  const den=d.reduce((a,b)=>a+b*b,0); const out=[]; for(let l=lo;l<=hi;l++){let s=0;for(let i=0;i+l<n;i++)s+=d[i]*d[i+l];out.push([l,s/den*n/(n-l)]);} return out;}
const res={};
for(const [piso,c] of Object.entries(cfg)){
  const R={};
  const pal=load(`${base}/${piso}/paleta.png`);
  R.paleta=c.rows.map((lab,ri)=>c.cx.map(x=>{let s=[0,0,0],n=0;for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const i=((c.ry[ri]+dy)*pal.width+x+dx)*4;for(let k=0;k<3;k++)s[k]+=pal.data[i+k];n++;}return hex(...s.map(v=>v/n));}));
  R.paletaRows=c.rows;
  const img=load(`${base}/${piso}/nivel.png`); const W=img.width,H=img.height,d=img.data;
  const px=[];let dark=0,sum=0,N=0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;const r=d[i],g=d[i+1],b=d[i+2];const l=luma(r,g,b);N++;sum+=l;if(l<0.12)dark++;if((x+y)%2==0)px.push([r,g,b]);}
  R.W=W;R.H=H;R.dark=dark/N*100;R.meanL=sum/N*100;
  {const cs=medianCut(px,24).map(o=>o.c);const cnt=new Array(24).fill(0);for(const p of px){let bi=0,bd=1e9;for(let q=0;q<cs.length;q++){const c=cs[q];const dd=(p[0]-c[0])**2+(p[1]-c[1])**2+(p[2]-c[2])**2;if(dd<bd){bd=dd;bi=q}}cnt[bi]++;}
R.dom=cs.map((c,q)=>({hex:hex(...c),share:cnt[q]/px.length*100,L:luma(...c)*100})).sort((a,b)=>b.share-a.share);}
  // luces
  const br=[];let nb=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;const r=d[i],g=d[i+1],b=d[i+2];if(luma(r,g,b)>0.55&&r>b+25){br.push([r,g,b]);}}
  R.lightShare=br.length/N*100;
  R.lights=br.length>50?medianCut(br,5).map(o=>({hex:hex(...o.c),share:o.n/N*100})).sort((a,b)=>b.share-a.share):[];
  // run lengths
  const hist={};let tot=0;
  const T=40;
  for(let y=0;y<H;y++){let run=1;for(let x=1;x<W;x++){const i=(y*W+x)*4,j=i-4;const df=Math.abs(d[i]-d[j])+Math.abs(d[i+1]-d[j+1])+Math.abs(d[i+2]-d[j+2]);if(df>T){hist[run]=(hist[run]||0)+1;tot++;run=1}else run++;}}
  const hs=Object.entries(hist).map(([k,v])=>[+k,v]).sort((a,b)=>b[1]-a[1]);
  R.runModal=hs.slice(0,6).map(([k,v])=>`${k}px:${(v/tot*100).toFixed(1)}%`);
  const sorted=[];for(const [k,v] of Object.entries(hist))for(let i=0;i<Math.min(v,1);i++);
  let acc=0,med=0;for(const [k,v] of Object.entries(hist).map(([k,v])=>[+k,v]).sort((a,b)=>a[0]-b[0])){acc+=v;if(acc>=tot/2){med=k;break;}}
  R.runMedian=med;
  // gradient column/row profiles
  const colP=new Array(W).fill(0),rowP=new Array(H).fill(0);
  for(let y=1;y<H;y++)for(let x=1;x<W;x++){const i=(y*W+x)*4;const gx=Math.abs(d[i]-d[i-4])+Math.abs(d[i+1]-d[i-3])+Math.abs(d[i+2]-d[i-2]);const j=i-W*4;const gy=Math.abs(d[i]-d[j])+Math.abs(d[i+1]-d[j+1])+Math.abs(d[i+2]-d[j+2]);colP[x]+=gx;rowP[y]+=gy;}
  const best=(p,lo,hi)=>autocorr(p,lo,hi).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([l,v])=>`${l}(${v.toFixed(2)})`);
  R.tileX=best(colP,20,60);R.tileY=best(rowP,20,60);
  R.artX=best(colP,2,12);R.artY=best(rowP,2,12);
  // phase concentration for k=2..8 using strong horizontal edges
  R.phase={};
  for(let k=2;k<=8;k++){const bins=new Array(k).fill(0);let n=0;for(let y=0;y<H;y++)for(let x=1;x<W;x++){const i=(y*W+x)*4,j=i-4;const df=Math.abs(d[i]-d[j])+Math.abs(d[i+1]-d[j+1])+Math.abs(d[i+2]-d[j+2]);if(df>T){bins[x%k]++;n++;}}
    R.phase[k]=(Math.max(...bins)/n*k).toFixed(2);}
  res[piso]=R;
}
fs.writeFileSync('result.json',JSON.stringify(res,null,1));
for(const [p,R] of Object.entries(res)){
  console.log('\n=== '+p,R.W+'x'+R.H,'dark<12%:',R.dark.toFixed(1),'meanL:',R.meanL.toFixed(1),'lightShare:',R.lightShare.toFixed(1));
  R.paleta.forEach((r,i)=>console.log(' ',R.paletaRows[i],r.join(' ')));
  console.log(' dom',R.dom.map(o=>`${o.hex} ${o.share.toFixed(1)}`).join(' | '));
  console.log(' lights',R.lights.map(o=>`${o.hex} ${o.share.toFixed(2)}`).join(' | '));
  console.log(' runs',R.runModal.join(' '),'median',R.runMedian);
  console.log(' tileX',R.tileX.join(' '),'tileY',R.tileY.join(' '),'artX',R.artX.join(' '),'artY',R.artY.join(' '));
  console.log(' phase',JSON.stringify(R.phase));
}
