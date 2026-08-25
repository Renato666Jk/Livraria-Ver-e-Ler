// Fotos que acompanham o site, exibidas na Galeria quando o backend nao esta
// no ar. Os arquivos ficam em frontend/public/images/galeria/.
//
// Assim que o backend responde, a galeria passa a usar as fotos do banco de
// dados e esta lista deixa de ser usada.

const fotosGaleria = [
    {
        "id": "posse-academia-letras",
        "src": "/images/galeria/posse-academia-letras.jpg",
        "title": "Posse na Academia de Letras do Brasil",
        "caption": "Sandro Gonçalves com a beca e a medalha da ALB-RS, na Livraria Ver e Ler.",
        "category": "institucional"
    },
    {
        "id": "entrega-certificado-alb",
        "src": "/images/galeria/entrega-certificado-alb.jpg",
        "title": "Entrega de certificado da ALB-RS",
        "caption": "Homenagem realizada no salão da livraria, entre as estantes.",
        "category": "institucional"
    },
    {
        "id": "placa-alb-rs",
        "src": "/images/galeria/placa-alb-rs.jpg",
        "title": "Estabelecimento apoiado pela ALB-RS",
        "caption": "A placa da Academia de Letras do Brasil, seccional Rio Grande do Sul.",
        "category": "institucional"
    },
    {
        "id": "mais-que-uma-livraria",
        "src": "/images/galeria/mais-que-uma-livraria.jpg",
        "title": "Mais que uma livraria",
        "caption": "Quadros, livros e objetos dividem o mesmo espaço.",
        "category": "livraria"
    },
    {
        "id": "nossas-estantes",
        "src": "/images/galeria/nossas-estantes.jpg",
        "title": "Nossas estantes",
        "caption": "O letreiro da Livraria Ver e Ler sobre as prateleiras iluminadas.",
        "category": "livraria"
    }
];

export default fotosGaleria;
