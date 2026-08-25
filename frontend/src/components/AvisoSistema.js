import { useState, useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import api from '../lib/api';

/**
 * Faixa de aviso quando o banco de dados não responde.
 *
 * Sem isto, a pessoa clica em Entrar, recebe um erro solto e não sabe se
 * errou a senha ou se o site está com problema. A faixa deixa claro que a
 * falha não é dela.
 *
 * Fica calada quando está tudo certo — e também quando a própria consulta
 * de saúde falha, porque aí o problema é a rede da pessoa, e o cliente de
 * API já trata isso.
 */
const AvisoSistema = () => {
    const [fora, setFora] = useState(false);
    const [fechado, setFechado] = useState(false);

    useEffect(() => {
        let vivo = true;

        const conferir = async () => {
            try {
                const { data } = await api.get('/saude');
                if (vivo) setFora(data?.banco?.conectado === false);
            } catch {
                // API inalcançável: não é o caso que esta faixa cobre.
                if (vivo) setFora(false);
            }
        };

        conferir();
        // Reconsulta de minuto em minuto, para a faixa sumir sozinha quando
        // o banco voltar.
        const timer = setInterval(conferir, 60000);
        return () => {
            vivo = false;
            clearInterval(timer);
        };
    }, []);

    if (!fora || fechado) return null;

    return (
        <div
            className="fixed top-20 left-0 right-0 z-40 bg-[#8B0000] text-[#FDFBF7]"
            role="status"
            data-testid="aviso-banco-fora"
        >
            <div className="max-w-7xl mx-auto px-6 md:px-12 py-3 flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 flex-shrink-0" strokeWidth={1.5} />
                <p className="text-sm flex-1 leading-relaxed">
                    O banco de dados está fora do ar. Entrar na conta, criar conta e
                    finalizar compras não vão funcionar até ele voltar. O restante do
                    site continua disponível.
                </p>
                <button
                    onClick={() => setFechado(true)}
                    className="p-1 hover:opacity-70 transition-opacity flex-shrink-0"
                    aria-label="Fechar aviso"
                >
                    <X className="w-4 h-4" strokeWidth={2} />
                </button>
            </div>
        </div>
    );
};

export default AvisoSistema;
