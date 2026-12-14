import {criarSessaoBancada} from '../web/js/tiedye-v35.mjs';
const s=criarSessaoBancada(),a=s.nova();if(!s.valida(a))throw Error('sessão inicial');const b=s.nova();if(s.valida(a)||!s.valida(b))throw Error('sessão antiga');const c=s.capturar();if(c!==b)throw Error('captura');s.nova();if(s.valida(c))throw Error('callback tardio');console.log('4 verificações de isolamento de sessão aprovadas');
