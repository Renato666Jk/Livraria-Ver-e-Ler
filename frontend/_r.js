// Confere as ligacoes entre a interface e o backend, sem depender do sandbox.
const fs=require('fs');
const src=fs.readFileSync('src/pages/Painel.js','utf8');
const api=fs.readFileSync('../backend/server.py','utf8');

const falhas=[];
const checa=(n,c,e='')=>{console.log((c?'  OK    ':'  FALHA ')+n+(!c&&e?'  -> '+e:'')); if(!c) falhas.push(n);};

// 1. toda rota chamada pela tela existe no backend
const chamadas=[...src.matchAll(/api\.(get|post|put|delete)\(`?['\`]([^'\`]+)/g)]
  .map(m=>[m[1].toUpperCase(), m[2].replace(/\$\{[^}]*\}/g,'{x}').split('?')[0]]);
console.log('\n=== A tela chama '+chamadas.length+' rotas ===');
for (const [metodo, rota] of chamadas) {
  const padrao = rota.replace(/\{x\}/g,'\\{[a-z_]+\\}').replace(/\//g,'\\/');
  const re = new RegExp('@api_router\\.'+metodo.toLowerCase()+'\\("'+padrao+'"');
  checa(`${metodo} ${rota}`, re.test(api), 'nao existe no backend');
}

// 2. as situacoes de pedido batem dos dois lados
const backStatus=(api.match(/STATUS_PEDIDO = \(([^)]*)\)/)||[])[1]||'';
checa('situacoes de pedido definidas no backend', backStatus.includes('entregue'), backStatus);
checa('a tela usa a lista que vem do servidor', src.includes('pedidos.situacoes.map'), 'lista fixa na tela');

// 3. exportacao
for (const tipo of ['usuarios','pedidos','livros'])
  checa(`botao de exportar ${tipo}`, src.includes(`exportar('${tipo}')`));
checa('CSV pedido como blob', src.includes("responseType: 'blob'"), 'sem blob o arquivo sai corrompido');

// 4. acoes destrutivas pedem confirmacao
for (const [acao, marca] of [['remover usuario','confirmando === `d-${u.id}`'],
                             ['remover livro','confirmando === `rm-${l.id}`'],
                             ['remover avaliacao','confirmando === `av-${a.id}`']])
  checa(`${acao} pede confirmacao`, src.includes(marca), 'apaga direto');

console.log('\n'+'='.repeat(46)+'\nFALHAS: '+falhas.length);
falhas.forEach(f=>console.log('  - '+f));
process.exit(falhas.length?1:0);
