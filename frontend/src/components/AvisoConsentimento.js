import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ShieldCheck, X, FileText, Loader2, Check } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api, { mensagemDoErro } from '../lib/api';

/**
 * Pede o aceite do termo a quem ainda não aceitou.
 *
 * Dois casos caem aqui: quem foi cadastrado pelo proprietário — ninguém pode
 * consentir no lugar de outra pessoa (LGPD art. 8º) — e quem aceitou uma
 * versão anterior do termo, porque consentimento dado para uma finalidade
 * não vale para outra.
 *
 * A faixa é dispensável na hora, mas volta no próximo acesso: insistir sem
 * bloquear é o equilíbrio entre cumprir a lei e não sequestrar a navegação.
 */
const AvisoConsentimento = () => {
    const { user, checkAuth } = useAuth();
    const [termo, setTermo] = useState(null);
    const [aberto, setAberto] = useState(false);
    const [dispensado, setDispensado] = useState(false);
    const [aceitando, setAceitando] = useState(false);

    const pendente = Boolean(user?.consentimento?.pendente);

    useEffect(() => {
        if (!pendente || termo) return;
        api.get('/lgpd/termo').then(({ data }) => setTermo(data)).catch(() => {});
    }, [pendente, termo]);

    if (!pendente || dispensado) return null;

    const aceitar = async () => {
        setAceitando(true);
        try {
            await api.post('/lgpd/aceitar', {});
            toast.success('Consentimento registrado. Obrigado.');
            setAberto(false);
            await checkAuth();
        } catch (e) {
            toast.error(mensagemDoErro(e, 'Não foi possível registrar o aceite.'));
        } finally {
            setAceitando(false);
        }
    };

    const atualizacao = user?.consentimento?.motivo === 'termo atualizado';

    return (
        <>
            <div
                className="fixed bottom-0 left-0 right-0 z-40 bg-[#0A1128] text-[#FDFBF7] border-t-2 border-[#D4AF37]"
                role="region"
                aria-label="Consentimento de dados pendente"
                data-testid="aviso-consentimento"
            >
                <div className="max-w-7xl mx-auto px-6 md:px-12 py-5 flex flex-wrap items-center gap-5">
                    <ShieldCheck className="w-6 h-6 text-[#D4AF37] flex-shrink-0" strokeWidth={1.5} />

                    <p className="text-sm flex-1 min-w-[240px] leading-relaxed">
                        {atualizacao ? (
                            <>
                                O termo de tratamento de dados foi atualizado para a versão{' '}
                                {user.consentimento.versao_atual}. Precisamos do seu aceite de novo.
                            </>
                        ) : (
                            <>
                                Falta o seu aceite do termo de tratamento de dados. Sua conta foi criada
                                pela livraria, e <strong>ninguém pode consentir no seu lugar</strong>.
                            </>
                        )}
                    </p>

                    <div className="flex items-center gap-3 flex-wrap">
                        <button
                            onClick={() => setAberto(true)}
                            className="text-sm text-[#D4AF37] hover:text-[#FDFBF7] transition-colors inline-flex items-center gap-2"
                            data-testid="ler-termo-consentimento"
                        >
                            <FileText className="w-4 h-4" strokeWidth={1.5} />
                            Ler o termo
                        </button>
                        <button
                            onClick={aceitar}
                            disabled={aceitando}
                            className="px-5 py-2.5 bg-[#D4AF37] text-[#0A1128] text-sm font-medium hover:bg-[#C5A059] transition-colors disabled:opacity-60 inline-flex items-center gap-2"
                            data-testid="aceitar-consentimento"
                        >
                            {aceitando ? (
                                <><Loader2 className="w-4 h-4 animate-spin" />Registrando...</>
                            ) : (
                                <><Check className="w-4 h-4" strokeWidth={2} />Li e aceito</>
                            )}
                        </button>
                        <button
                            onClick={() => setDispensado(true)}
                            className="p-2 text-[#FDFBF7]/60 hover:text-[#FDFBF7] transition-colors"
                            title="Agora não — volta no próximo acesso"
                            aria-label="Dispensar por enquanto"
                            data-testid="dispensar-consentimento"
                        >
                            <X className="w-4 h-4" strokeWidth={2} />
                        </button>
                    </div>
                </div>
            </div>

            {aberto && termo && (
                <div
                    className="fixed inset-0 z-[120] bg-[#0A1128]/85 flex items-center justify-center p-4"
                    onClick={() => setAberto(false)}
                    data-testid="modal-termo-consentimento"
                >
                    <div
                        className="bg-[#FDFBF7] w-full max-w-3xl max-h-[85vh] flex flex-col"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between p-7 border-b border-[#EAE6D9]">
                            <div>
                                <h2 className="font-heading text-2xl text-[#0A1128]">
                                    Termo de tratamento de dados
                                </h2>
                                <p className="text-sm text-[#4A4A4A] mt-1">
                                    Versão {termo.versao} · {termo.data}
                                </p>
                            </div>
                            <button
                                onClick={() => setAberto(false)}
                                className="p-2 text-[#4A4A4A] hover:text-[#0A1128]"
                                aria-label="Fechar"
                            >
                                <X className="w-6 h-6" strokeWidth={1.5} />
                            </button>
                        </div>

                        <div className="overflow-y-auto p-7">
                            <pre className="whitespace-pre-wrap font-body text-sm text-[#4A4A4A] leading-relaxed">
                                {termo.texto}
                            </pre>
                        </div>

                        <div className="p-6 border-t border-[#EAE6D9] flex flex-wrap items-center gap-4">
                            <button
                                onClick={aceitar}
                                disabled={aceitando}
                                className="btn-primary flex items-center gap-2 disabled:opacity-60"
                                data-testid="aceitar-no-modal-consentimento"
                            >
                                {aceitando ? (
                                    <><Loader2 className="w-4 h-4 animate-spin" />Registrando...</>
                                ) : (
                                    'Li e aceito'
                                )}
                            </button>
                            <Link
                                to="/meus-dados"
                                onClick={() => setAberto(false)}
                                className="text-sm text-[#4A4A4A] hover:text-[#0A1128] transition-colors"
                            >
                                Ver o que vocês guardam sobre mim
                            </Link>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default AvisoConsentimento;
