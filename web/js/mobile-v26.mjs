export function novoAdaptativo(){return {nivel:1,ruins:0,bons:0};}
const nomes=['economia','equilibrado','qualidade'];
export function qualidadeAdaptativa(s,ms,alvo=30){
 if(!Number.isFinite(ms)||ms<=0||ms>250||!Number.isFinite(alvo)||alvo<=0)return nomes[s.nivel];
 let prazo=1000/alvo;
 if(ms>prazo*1.35){s.ruins++;s.bons=0;}else if(ms<prazo*1.08){s.bons++;s.ruins=0;}else{s.bons=0;s.ruins=0;}
 if(s.ruins>=18&&s.nivel>0){s.nivel--;s.ruins=s.bons=0;}
 // Upgrade only from economy after sustained stable frames; never auto-enable high on mobile.
 if(s.bons>=150&&s.nivel<1){s.nivel++;s.ruins=s.bons=0;}
 return nomes[s.nivel];
}
export function girarFoto(im,turn=0){
 if(!Number.isInteger(turn)||turn<0||turn>3||!Number.isInteger(im?.w)||!Number.isInteger(im?.h)||im.w<1||im.h<1||im.w*im.h>1e6||im.p?.length!==im.w*im.h*4)throw Error('Imagem ou rotação inválida');
 if(!turn)return im;let w=turn%2?im.h:im.w,h=turn%2?im.w:im.h,p=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<im.h;y++)for(let x=0;x<im.w;x++){let [a,b]=turn===1?[im.h-1-y,x]:turn===2?[im.w-1-x,im.h-1-y]:[y,im.w-1-x];for(let c=0;c<4;c++)p[(b*w+a)*4+c]=im.p[(y*im.w+x)*4+c];}
 return {w,h,p};
}
