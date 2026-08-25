const parser = require('@babel/parser');
const fs = require('fs');
const arquivos = ['src/pages/Institucional.js', 'src/App.js', 'src/components/Header.js'];
let erros = 0;
for (const f of arquivos) {
  try {
    parser.parse(fs.readFileSync(f, 'utf8'), {
      sourceType: 'module',
      plugins: ['jsx', 'classProperties', 'optionalChaining', 'nullishCoalescingOperator'],
    });
    console.log('  OK    ' + f);
  } catch (e) {
    erros++;
    console.log('  FALHA ' + f + ' -> ' + e.message);
  }
}
console.log(erros === 0 ? '\nSintaxe/JSX: tudo certo' : '\n' + erros + ' arquivo(s) com erro');
