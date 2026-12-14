import {progressoRolo} from '../web/js/tiedye-v35.mjs';
let count=0;function eq(a,b){if(Math.abs(a-b)>1e-10)throw Error(a+' != '+b);count++}
eq(progressoRolo(.5,120,480,'fold'),.75);eq(progressoRolo(.5,-120,480,'fold'),.25);
eq(progressoRolo(.9,200,480,'fold'),1);eq(progressoRolo(.1,-200,480,'fold'),0);
eq(progressoRolo(.5,120,480,'unfold'),.25);eq(progressoRolo(.5,-120,480,'unfold'),.25);
eq(progressoRolo(.5,120,100,'fold'),1);eq(progressoRolo(.5,120,0,'fold'),.5);
eq(progressoRolo(.5,NaN,480,'fold'),.5);eq(progressoRolo(.5,200,480,'fold',.6),.6);
for(let i=0;i<1000;i++){let f=.5;f=progressoRolo(f,20,480,'fold');f=progressoRolo(f,-20,480,'fold');eq(f,.5)}
console.log(JSON.stringify({checks:count}));
