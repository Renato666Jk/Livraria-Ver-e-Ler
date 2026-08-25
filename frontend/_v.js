const parser=require('@babel/parser'), fs=require('fs'), path=require('path');
const arquivos=[]; (function anda(d){ for(const f of fs.readdirSync(d)){ const c=path.join(d,f);
  if(fs.statSync(c).isDirectory()){ if(f!=='ui') anda(c); } else if(f.endsWith('.js')) arquivos.push(c);} })('src');
let erros=0;
for(const f of arquivos){ try{ parser.parse(fs.readFileSync(f,'utf8'),{sourceType:'module',plugins:['jsx','optionalChaining','nullishCoalescingOperator']}); }
  catch(e){ erros++; console.log('  ERRO '+f+' -> '+e.message); } }
console.log(`  ${arquivos.length} arquivos, ${erros===0?'sintaxe/JSX tudo certo':erros+' com erro'}`);
// icones usados sem import
for(const f of ['src/pages/Painel.js','src/pages/MeusDados.js']){
  const src=fs.readFileSync(f,'utf8');
  const imp=new Set(((src.match(/import \{([\s\S]*?)\} from 'lucide-react';/)||[])[1]||'').split(',').map(s=>s.trim()).filter(Boolean));
  const usados=new Set([...src.matchAll(/<([A-Z][A-Za-z0-9]*)\s/g)].map(m=>m[1]));
  const conhecidos=new Set(['Numero','Secao','Barra','Navigate','Link','Direito','Icone']);
  const faltam=[...usados].filter(u=>!imp.has(u)&&!conhecidos.has(u));
  console.log(`  ${faltam.length?'FALHA':'OK   '}  ${path.basename(f)}: ${imp.size} icones importados, faltando: ${faltam.join(', ')||'nenhum'}`);
}
