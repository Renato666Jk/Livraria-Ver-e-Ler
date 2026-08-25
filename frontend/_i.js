// Usa a AST em vez de regex: pega os imports de verdade, e nao um trecho colado.
const parser=require('@babel/parser'), fs=require('fs'), path=require('path');
for (const f of ['src/pages/Login.js','src/pages/Painel.js']) {
  const src=fs.readFileSync(f,'utf8');
  const ast=parser.parse(src,{sourceType:'module',plugins:['jsx','optionalChaining','nullishCoalescingOperator']});
  const importados=new Set();
  for(const n of ast.program.body)
    if(n.type==='ImportDeclaration')
      for(const e of n.specifiers) importados.add(e.local.name);
  const usados=new Set([...src.matchAll(/<([A-Z][A-Za-z0-9]*)[\s/>]/g)].map(m=>m[1]));
  const locais=new Set([...src.matchAll(/(?:const|function)\s+([A-Z][A-Za-z0-9]*)/g)].map(m=>m[1]));
  const destr=new Set([...src.matchAll(/icone:\s*([A-Z][A-Za-z0-9]*)/g)].map(m=>m[1]));
  const faltam=[...usados].filter(u=>!importados.has(u)&&!locais.has(u)&&!destr.has(u));
  console.log(`  ${faltam.length?'FALHA':'OK   '}  ${path.basename(f)}: ${importados.size} imports, ${usados.size} componentes usados, faltando: ${faltam.join(', ')||'nenhum'}`);
}
