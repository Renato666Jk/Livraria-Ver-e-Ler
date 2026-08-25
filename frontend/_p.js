const parser = require('@babel/parser'), fs = require('fs');
const arquivos = ['src/pages/Gallery.js','src/data/categoriasGaleria.js','src/data/fotosGaleria.js','src/App.js','src/components/Header.js'];
let erros = 0;
for (const f of arquivos) {
  try { parser.parse(fs.readFileSync(f,'utf8'), { sourceType:'module', plugins:['jsx','optionalChaining','nullishCoalescingOperator'] }); console.log('  OK    '+f); }
  catch(e){ erros++; console.log('  FALHA '+f+' -> '+e.message); }
}
console.log(erros===0 ? '\nSintaxe/JSX: tudo certo' : '\n'+erros+' com erro');
