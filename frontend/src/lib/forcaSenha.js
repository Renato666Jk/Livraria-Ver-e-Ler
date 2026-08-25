// Espelho, no navegador, da política de senha do backend
// (backend/seguranca.py). Serve para avisar a pessoa enquanto ela digita.
//
// A validação que vale é sempre a do servidor: o navegador é território do
// usuário e não decide segurança. Isto aqui é conveniência, não defesa.

const SENHAS_PROIBIDAS = [
    '123456', '123456789', '12345678', 'password', 'senha', 'senha123',
    'qwerty', 'abc123', '111111', '123123', 'admin', 'admin123',
    'iloveyou', 'letmein', 'welcome', 'monkey', 'dragon', 'sunshine',
    'princess', 'football', 'senhasenha', 'mudar123', 'trocar123',
    '1q2w3e4r', 'brasil', 'flamengo', 'corinthians', 'owner123',
];

export const TAMANHO_MINIMO = 10;

const semAcento = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '');

const ehSequencia = (t) => {
    if (t.length < 4) return false;
    const passos = new Set();
    for (let i = 0; i < t.length - 1; i++) passos.add(t.charCodeAt(i + 1) - t.charCodeAt(i));
    return passos.size === 1 && (passos.has(1) || passos.has(-1));
};

/** Devolve { aceita, motivo } — mesma regra do servidor. */
export function avaliarSenha(senha, email = '', nome = '') {
    if (!senha) return { aceita: false, motivo: 'Informe uma senha.' };
    if (senha.length < TAMANHO_MINIMO)
        return { aceita: false, motivo: `A senha precisa de pelo menos ${TAMANHO_MINIMO} caracteres.` };
    if (senha.length > 128) return { aceita: false, motivo: 'A senha passa de 128 caracteres.' };

    const baixa = semAcento(senha.toLowerCase());

    if (SENHAS_PROIBIDAS.includes(baixa))
        return { aceita: false, motivo: 'Essa senha é comum demais. Escolha outra.' };
    if (SENHAS_PROIBIDAS.some((p) => p.length >= 6 && baixa.includes(p)))
        return { aceita: false, motivo: 'A senha contém uma sequência comum demais. Escolha outra.' };

    if (email) {
        const usuario = semAcento(email.split('@')[0].toLowerCase());
        if (usuario.length >= 3 && baixa.includes(usuario))
            return { aceita: false, motivo: 'A senha não pode conter o seu e-mail.' };
    }
    if (nome) {
        for (const parte of semAcento(nome.toLowerCase()).split(/\s+/)) {
            if (parte.length >= 4 && baixa.includes(parte))
                return { aceita: false, motivo: 'A senha não pode conter o seu nome.' };
        }
    }
    if (/^(.)\1+$/.test(senha))
        return { aceita: false, motivo: 'A senha não pode ser um único caractere repetido.' };
    if (ehSequencia(baixa))
        return { aceita: false, motivo: 'A senha não pode ser uma sequência como 123456 ou abcdef.' };

    const variedade = [/[a-z]/, /[A-Z]/, /\d/, /[^\w\s]/].filter((r) => r.test(senha)).length;
    if (variedade < 2 && senha.length < 16)
        return { aceita: false, motivo: 'Misture letras e números, ou use uma frase mais longa.' };

    return { aceita: true, motivo: '' };
}

/** Nota de 0 a 100, só para a barrinha. */
export function forcaSenha(senha) {
    if (!senha) return 0;
    let nota = Math.min(senha.length * 4, 50);
    nota += 10 * [/[a-z]/, /[A-Z]/, /\d/, /[^\w\s]/].filter((r) => r.test(senha)).length;
    if (new Set(senha).size < senha.length / 2) nota -= 15;
    if (SENHAS_PROIBIDAS.includes(semAcento(senha.toLowerCase()))) nota = 5;
    return Math.max(0, Math.min(100, nota));
}

export function rotuloDaForca(nota) {
    if (nota < 30) return { texto: 'Fraca', cor: '#8B0000' };
    if (nota < 55) return { texto: 'Razoável', cor: '#C5A059' };
    if (nota < 80) return { texto: 'Boa', cor: '#D4AF37' };
    return { texto: 'Forte', cor: '#2D6A4F' };
}
