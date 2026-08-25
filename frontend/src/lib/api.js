// Cliente HTTP unico da aplicacao.
//
// Duas coisas acontecem aqui, e por isso todo pedido deve passar por este
// arquivo em vez de chamar axios direto:
//
// 1. CSRF. O backend so aceita POST/PUT/DELETE se o token que ele gravou no
//    cookie voltar tambem no cabecalho. Um site malicioso consegue fazer o
//    navegador enviar o cookie, mas nao consegue LER o cookie para copia-lo
//    no cabecalho — e isso que derruba o ataque.
//
// 2. Mensagens de erro. Traduz 429, 403 e queda de rede para algo que a
//    pessoa entenda, em vez de "Request failed with status code 429".

import axios from 'axios';

export const API = process.env.REACT_APP_BACKEND_URL + '/api';

const api = axios.create({
    baseURL: API,
    withCredentials: true,
    timeout: 30000,
});

function lerCookie(nome) {
    const alvo = `${nome}=`;
    const achado = document.cookie
        .split(';')
        .map((c) => c.trim())
        .find((c) => c.startsWith(alvo));
    return achado ? decodeURIComponent(achado.slice(alvo.length)) : null;
}

const METODOS_QUE_ALTERAM = ['post', 'put', 'patch', 'delete'];

api.interceptors.request.use((config) => {
    if (METODOS_QUE_ALTERAM.includes((config.method || '').toLowerCase())) {
        const token = lerCookie('csrf_token');
        if (token) config.headers['X-CSRF-Token'] = token;
    }
    return config;
});

api.interceptors.response.use(
    (resposta) => resposta,
    (erro) => {
        const status = erro.response?.status;
        const detalhe = erro.response?.data?.detail;

        if (!erro.response) {
            erro.mensagem = 'Não foi possível falar com o servidor. Verifique sua conexão.';
        } else if (status === 429) {
            erro.mensagem = detalhe || 'Muitas tentativas seguidas. Aguarde um instante.';
        } else if (status === 403 && String(detalhe).includes('segurança')) {
            erro.mensagem = 'Sua sessão expirou. Recarregue a página e tente de novo.';
        } else if (status === 413) {
            erro.mensagem = 'O arquivo é grande demais.';
        } else {
            erro.mensagem = detalhe || 'Algo deu errado. Tente novamente.';
        }
        return Promise.reject(erro);
    }
);

/** Mensagem pronta para mostrar ao usuário, venha de onde vier o erro. */
export const mensagemDoErro = (erro, padrao = 'Algo deu errado.') =>
    erro?.mensagem || erro?.response?.data?.detail || padrao;

export default api;
