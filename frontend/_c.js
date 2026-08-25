const parser=require('@babel/parser'), fs=require('fs');
const src=fs.readFileSync('src/pages/Painel.js','utf8');
try{
  const ast=parser.parse(src,{sourceType:'module',plugins:['jsx','optionalChaining','nullishCoalescingOperator']});
  console.log('  OK    sintaxe/JSX do Painel.js');
}catch(e){ console.log('  FALHA sintaxe -> '+e.message); process.exit(1); }

// todo icone usado precisa estar importado
const imports=(src.match(/import \{([\s\S]*?)\} from 'lucide-react';/)||[])[1]||'';
const importados=new Set(imports.split(',').map(s=>s.trim()).filter(Boolean));
const usados=new Set([...src.matchAll(/<([A-Z][A-Za-z0-9]*)\s/g)].map(m=>m[1]));
const conhecidos=new Set(['Numero','Secao','Barra','Navigate','Link','Loader2']);
const faltando=[...usados].filter(u=>!importados.has(u)&&!conhecidos.has(u));
console.log('  '+(faltando.length?'FALHA':'OK   ')+'  icones: '+importados.size+' importados, usados sem import: '+(faltando.join(', ')||'nenhum'));
if(faltando.length) process.exit(1);
