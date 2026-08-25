// Categorias da Galeria de Fotos.
//
// `id` precisa bater com CATEGORIAS_GALERIA em backend/server.py.
// `texto` e opcional: quando existe, aparece acima das fotos ao filtrar
// por aquela categoria.

const categoriasGaleria = [
    {
        id: 'livraria',
        nome: 'A Livraria',
        texto: '',
    },
    {
        id: 'institucional',
        nome: 'Institucional',
        titulo: 'Reconhecimento da Academia de Letras do Brasil – RS',
        texto:
            'Um momento especial para a Livraria Ver e Ler: Uiara e Sandro Gonçalves ' +
            'recebem do presidente da Academia de Letras do Brasil – RS, Milton Pantaleão ' +
            'Júnior, a placa que representa o reconhecimento e o apoio à nossa atuação na ' +
            'promoção do livro, da leitura e da literatura.',
    },
    {
        id: 'eventos',
        nome: 'Eventos',
        texto: '',
    },
];

export const CATEGORIA_PADRAO = 'livraria';

export const nomeDaCategoria = (id) =>
    categoriasGaleria.find((c) => c.id === id)?.nome || id;

export default categoriasGaleria;
