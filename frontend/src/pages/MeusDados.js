import { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
    ShieldCheck, Download, Trash2, FileText, Loader2, AlertTriangle,
    Check, X, Lock, Clock, Pencil, Save, KeyRound, Mail,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api, { mensagemDoErro } from '../lib/api';

const formatarData = (iso) => {
    if (!iso) return '—';
    try {
        return new Date(iso).toLocaleString('pt-BR', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit',
        });
    } catch {
        return iso;
    }
};

const Direito = ({ artigo, titulo, texto, children }) => (
    <div className="bg-white border border-[#EAE6D9] p-7">
        <p className="overline mb-2">{artigo}</p>
        <h3 className="font-heading text-xl text-[#0A1128] mb-3">{titulo}</h3>
        <p className="text-sm text-[#4A4A4A] leading-relaxed mb-6">{texto}</p>
        {children}
    </div>
);

const MeusDados = () => {
    const { user, loading: carregandoAuth, logout, checkAuth } = useAuth();
    const navigate = useNavigate();

    const [dados, setDados] = useState(null);
    const [termo, setTermo] = useState(null);
    const [carregando, setCarregando] = useState(true);
    const [baixando, setBaixando] = useState(false);
    const [apagando, setApagando] = useState(false);
    const [confirmando, setConfirmando] = useState(false);
    const [textoConfirmacao, setTextoConfirmacao] = useState('');
    const [verTermo, setVerTermo] = useState(false);
    const [editando, setEditando] = useState(false);
    const [salvando, setSalvando] = useState(false);
    const [form, setForm] = useState({ name: '', email: '', whatsapp: '',
                                       senha_atual: '', senha_nova: '' });

    useEffect(() => {
        if (!user) return;
        (async () => {
            try {
                const [d, t] = await Promise.all([
                    api.get('/lgpd/meus-dados'),
                    api.get('/lgpd/termo'),
                ]);
                setDados(d.data);
                setTermo(t.data);
            } catch (e) {
                toast.error(mensagemDoErro(e, 'Não foi possível carregar seus dados.'));
            } finally {
                setCarregando(false);
            }
        })();
    }, [user]);

    const abrirEdicao = () => {
        setForm({
            name: dados?.titular?.nome || '',
            email: dados?.titular?.email || '',
            whatsapp: dados?.titular?.whatsapp || '',
            senha_atual: '',
            senha_nova: '',
        });
        setEditando(true);
    };

    // Trocar e-mail ou senha exige a senha atual; mudar só o nome, não.
    const precisaSenhaAtual =
        (form.email || '').trim().toLowerCase() !== (dados?.titular?.email || '').toLowerCase() ||
        Boolean(form.senha_nova.trim());

    const salvar = async (e) => {
        e.preventDefault();
        setSalvando(true);
        try {
            const corpo = {
                name: form.name.trim(),
                email: form.email.trim(),
                whatsapp: form.whatsapp.trim(),
            };
            if (form.senha_nova.trim()) corpo.senha_nova = form.senha_nova.trim();
            if (precisaSenhaAtual) corpo.senha_atual = form.senha_atual;

            const { data } = await api.put('/auth/meu-perfil', corpo);
            toast.success(data.mensagem || 'Dados atualizados.');
            setEditando(false);
            await checkAuth();
            const novos = await api.get('/lgpd/meus-dados');
            setDados(novos.data);
        } catch (err) {
            toast.error(mensagemDoErro(err, 'Não foi possível salvar.'));
        } finally {
            setSalvando(false);
        }
    };

    const baixar = async () => {
        setBaixando(true);
        try {
            const { data } = await api.get('/lgpd/meus-dados');
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `meus-dados-livraria-ver-e-ler.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            toast.success('Arquivo baixado.');
        } catch (e) {
            toast.error(mensagemDoErro(e, 'Não foi possível gerar o arquivo.'));
        } finally {
            setBaixando(false);
        }
    };

    const apagar = async () => {
        setApagando(true);
        try {
            await api.delete('/lgpd/minha-conta');
            toast.success('Seus dados foram eliminados.');
            await logout();
            navigate('/');
        } catch (e) {
            toast.error(mensagemDoErro(e, 'Não foi possível apagar a conta.'));
            setApagando(false);
        }
    };

    if (carregandoAuth) {
        return (
            <div className="pt-40 pb-40 text-center">
                <Loader2 className="w-8 h-8 text-[#D4AF37] animate-spin mx-auto" />
            </div>
        );
    }

    if (!user) return <Navigate to="/login" replace />;

    const consentimento = dados?.consentimento;

    return (
        <div className="pt-20 bg-[#F4F1EA] min-h-screen" data-testid="meus-dados-page">
            <section className="bg-[#0A1128] py-16">
                <div className="max-w-5xl mx-auto px-6 md:px-12">
                    <p className="text-[#D4AF37] text-xs uppercase tracking-[0.3em] mb-4">
                        Lei Geral de Proteção de Dados
                    </p>
                    <h1 className="font-heading text-4xl md:text-5xl text-[#FDFBF7] mb-5">
                        Meus dados
                    </h1>
                    <p className="text-[#FDFBF7]/70 max-w-2xl leading-relaxed">
                        Aqui você vê tudo o que a Livraria Ver e Ler guarda sobre você, baixa uma
                        cópia ou pede a eliminação. Sem justificar e sem custo, como manda a
                        Lei 13.709/2018.
                    </p>
                </div>
            </section>

            <div className="max-w-5xl mx-auto px-6 md:px-12 py-14">
                {carregando ? (
                    <div className="space-y-6">
                        {[...Array(3)].map((_, i) => (
                            <div key={i} className="h-40 bg-[#EAE6D9] animate-pulse" />
                        ))}
                    </div>
                ) : (
                    <>
                        {/* Como protegemos */}
                        <div className="bg-white border border-[#D4AF37] p-8 mb-10" data-testid="bloco-protecao">
                            <div className="flex items-start gap-4 mb-6">
                                <ShieldCheck className="w-8 h-8 text-[#D4AF37] flex-shrink-0" strokeWidth={1.5} />
                                <div>
                                    <h2 className="font-heading text-2xl text-[#0A1128] mb-2">
                                        Como os seus dados estão protegidos
                                    </h2>
                                    <p className="text-sm text-[#4A4A4A] leading-relaxed">
                                        Seu nome, e-mail e WhatsApp são gravados no banco de dados de forma
                                        cifrada, com criptografia híbrida pós-quântica. Quem obtivesse uma cópia
                                        do banco não conseguiria ler nada sem a chave privada, que fica fora dele.
                                    </p>
                                </div>
                            </div>
                            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-3 text-sm">
                                {[
                                    ['Algoritmo', dados?.protecao_aplicada?.algoritmo],
                                    ['Campos cifrados', dados?.protecao_aplicada?.dados_cifrados?.join(', ')],
                                    ['Sua senha', dados?.protecao_aplicada?.senha],
                                ].map(([k, v]) => (
                                    <div key={k} className="flex justify-between gap-4 border-b border-[#EAE6D9] pb-2.5">
                                        <dt className="text-[#4A4A4A]">{k}</dt>
                                        <dd className="text-[#0A1128] font-medium text-right">{v || '—'}</dd>
                                    </div>
                                ))}
                            </dl>
                        </div>

                        {/* O que guardamos */}
                        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                            <h2 className="font-heading text-2xl text-[#0A1128]">O que guardamos sobre você</h2>
                            {!editando && (
                                <button onClick={abrirEdicao}
                                    className="btn-primary inline-flex items-center gap-2"
                                    data-testid="btn-editar-meus-dados">
                                    <Pencil className="w-4 h-4" strokeWidth={1.5} />
                                    Editar meus dados
                                </button>
                            )}
                        </div>

                        {editando && (
                            <form onSubmit={salvar} className="bg-white border border-[#D4AF37] p-7 mb-10"
                                  data-testid="form-editar-meus-dados">
                                <h3 className="font-heading text-xl text-[#0A1128] mb-6">Editar meus dados</h3>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    <div>
                                        <label className="overline block mb-2">Nome</label>
                                        <input value={form.name}
                                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                                            className="input-boutique w-full" minLength={2} maxLength={120} required
                                            data-testid="meu-nome" />
                                    </div>
                                    <div>
                                        <label className="overline mb-2 flex items-center gap-2">
                                            <Mail className="w-3.5 h-3.5" strokeWidth={1.5} />E-mail
                                        </label>
                                        <input type="email" value={form.email}
                                            onChange={(e) => setForm({ ...form, email: e.target.value })}
                                            className="input-boutique w-full" required
                                            data-testid="meu-email" />
                                    </div>
                                    <div>
                                        <label className="overline block mb-2">WhatsApp</label>
                                        <input type="tel" value={form.whatsapp}
                                            onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                                            className="input-boutique w-full" maxLength={25}
                                            placeholder="+55 51 99999-8888" data-testid="meu-whatsapp" />
                                    </div>
                                    <div>
                                        <label className="overline mb-2 flex items-center gap-2">
                                            <KeyRound className="w-3.5 h-3.5" strokeWidth={1.5} />Nova senha
                                        </label>
                                        <input type="password" value={form.senha_nova}
                                            onChange={(e) => setForm({ ...form, senha_nova: e.target.value })}
                                            className="input-boutique w-full" maxLength={128}
                                            autoComplete="new-password"
                                            placeholder="Deixe em branco para manter"
                                            data-testid="minha-senha-nova" />
                                    </div>
                                </div>

                                {precisaSenhaAtual && (
                                    <div className="mt-6 bg-[#F4F1EA] border border-[#D4AF37]/30 p-5"
                                         data-testid="pede-senha-atual">
                                        <label className="overline block mb-2">Sua senha atual</label>
                                        <input type="password" value={form.senha_atual}
                                            onChange={(e) => setForm({ ...form, senha_atual: e.target.value })}
                                            className="input-boutique w-full" required autoComplete="current-password"
                                            data-testid="minha-senha-atual" />
                                        <p className="text-xs text-[#4A4A4A] mt-3 leading-relaxed">
                                            Mudar o e-mail ou a senha exige confirmar quem você é. É o que
                                            impede que alguém com acesso ao seu computador destravado assuma
                                            a sua conta.
                                        </p>
                                    </div>
                                )}

                                <div className="flex items-center gap-4 mt-7">
                                    <button type="submit" disabled={salvando}
                                        className="btn-primary flex items-center gap-2 disabled:opacity-60"
                                        data-testid="salvar-meus-dados">
                                        {salvando
                                            ? <><Loader2 className="w-4 h-4 animate-spin" />Salvando...</>
                                            : <><Save className="w-4 h-4" strokeWidth={1.5} />Salvar</>}
                                    </button>
                                    <button type="button" onClick={() => setEditando(false)} disabled={salvando}
                                        className="text-sm text-[#4A4A4A] hover:text-[#0A1128] transition-colors disabled:opacity-40">
                                        Cancelar
                                    </button>
                                </div>
                            </form>
                        )}
                        <div className="bg-white border border-[#EAE6D9] p-7 mb-10" data-testid="bloco-titular">
                            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-4 text-sm">
                                {[
                                    ['Nome', dados?.titular?.nome],
                                    ['E-mail', dados?.titular?.email],
                                    ['WhatsApp', dados?.titular?.whatsapp],
                                    ['Perfil', dados?.titular?.perfil],
                                    ['Conta criada em', formatarData(dados?.titular?.conta_criada_em)],
                                    ['Entradas na conta', dados?.acessos?.total_de_entradas ?? 0],
                                    ['Último acesso', formatarData(dados?.acessos?.ultimo_acesso)],
                                    ['Pedidos', dados?.pedidos?.length ?? 0],
                                    ['Manuscritos enviados', dados?.manuscritos_enviados?.length ?? 0],
                                    ['Avaliações escritas', dados?.avaliacoes_escritas?.length ?? 0],
                                ].map(([k, v]) => (
                                    <div key={k} className="flex justify-between gap-4 border-b border-[#EAE6D9] pb-3">
                                        <dt className="text-[#4A4A4A]">{k}</dt>
                                        <dd className="text-[#0A1128] font-medium text-right break-all">
                                            {v === null || v === undefined || v === '' ? '—' : String(v)}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        </div>

                        {/* Consentimento */}
                        <div className="bg-white border border-[#EAE6D9] p-7 mb-10" data-testid="bloco-consentimento">
                            <div className="flex flex-wrap items-start justify-between gap-5">
                                <div className="flex items-start gap-3">
                                    {consentimento?.aceito ? (
                                        <Check className="w-5 h-5 text-[#2D6A4F] flex-shrink-0 mt-0.5" strokeWidth={2} />
                                    ) : (
                                        <AlertTriangle className="w-5 h-5 text-[#C5A059] flex-shrink-0 mt-0.5" strokeWidth={1.5} />
                                    )}
                                    <div>
                                        <h3 className="font-heading text-xl text-[#0A1128] mb-1">
                                            {consentimento?.aceito ? 'Consentimento registrado' : 'Consentimento pendente'}
                                        </h3>
                                        {consentimento?.aceito && (
                                            <p className="text-sm text-[#4A4A4A] flex items-center gap-2">
                                                <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                                                Versão {consentimento.versao_termo} · aceita em {formatarData(consentimento.aceito_em)}
                                            </p>
                                        )}
                                    </div>
                                </div>
                                <button
                                    onClick={() => setVerTermo(true)}
                                    className="text-sm text-[#D4AF37] hover:text-[#C5A059] transition-colors inline-flex items-center gap-2"
                                    data-testid="btn-ver-termo"
                                >
                                    <FileText className="w-4 h-4" strokeWidth={1.5} />
                                    Ler o termo completo
                                </button>
                            </div>
                        </div>

                        {/* Direitos */}
                        <h2 className="font-heading text-2xl text-[#0A1128] mb-6">Seus direitos</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
                            <Direito
                                artigo="Art. 18, V"
                                titulo="Baixar meus dados"
                                texto="Leve com você uma cópia completa, em arquivo aberto, de tudo o que guardamos. É a portabilidade prevista na lei."
                            >
                                <button
                                    onClick={baixar}
                                    disabled={baixando}
                                    className="btn-primary inline-flex items-center gap-2 disabled:opacity-60"
                                    data-testid="btn-baixar-dados"
                                >
                                    {baixando ? (
                                        <><Loader2 className="w-4 h-4 animate-spin" />Gerando...</>
                                    ) : (
                                        <><Download className="w-4 h-4" strokeWidth={1.5} />Baixar em JSON</>
                                    )}
                                </button>
                            </Direito>

                            <Direito
                                artigo="Art. 18, VI"
                                titulo="Apagar minha conta"
                                texto="Elimina seus dados pessoais de imediato. Pedidos já feitos são anonimizados, não apagados, porque a lei fiscal obriga a guardá-los."
                            >
                                {!confirmando ? (
                                    <button
                                        onClick={() => setConfirmando(true)}
                                        className="inline-flex items-center gap-2 px-6 py-3 border border-[#8B0000] text-[#8B0000] hover:bg-[#8B0000] hover:text-[#FDFBF7] transition-colors text-sm font-medium"
                                        data-testid="btn-apagar-conta"
                                    >
                                        <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                                        Apagar meus dados
                                    </button>
                                ) : (
                                    <div className="bg-[#8B0000]/5 border border-[#8B0000]/30 p-5" data-testid="confirmar-exclusao">
                                        <p className="text-sm text-[#0A1128] mb-4 leading-relaxed">
                                            Esta ação não pode ser desfeita. Para confirmar, escreva{' '}
                                            <strong>APAGAR</strong> abaixo.
                                        </p>
                                        <input
                                            value={textoConfirmacao}
                                            onChange={(e) => setTextoConfirmacao(e.target.value)}
                                            placeholder="APAGAR"
                                            className="input-boutique w-full mb-4"
                                            data-testid="campo-confirmacao"
                                        />
                                        <div className="flex items-center gap-3">
                                            <button
                                                onClick={apagar}
                                                disabled={textoConfirmacao !== 'APAGAR' || apagando}
                                                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#8B0000] text-[#FDFBF7] text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed"
                                                data-testid="btn-confirmar-exclusao"
                                            >
                                                {apagando ? (
                                                    <><Loader2 className="w-4 h-4 animate-spin" />Apagando...</>
                                                ) : (
                                                    <><Trash2 className="w-4 h-4" strokeWidth={1.5} />Confirmar</>
                                                )}
                                            </button>
                                            <button
                                                onClick={() => { setConfirmando(false); setTextoConfirmacao(''); }}
                                                disabled={apagando}
                                                className="text-sm text-[#4A4A4A] hover:text-[#0A1128] transition-colors"
                                            >
                                                Cancelar
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </Direito>
                        </div>

                        <p className="text-sm text-[#4A4A4A] flex items-start gap-2.5 leading-relaxed">
                            <Lock className="w-4 h-4 flex-shrink-0 mt-0.5" strokeWidth={1.5} />
                            Nome, e-mail, WhatsApp e senha você corrige aqui mesmo, no botão acima. Qualquer
                            outra dúvida sobre seus dados pode ser enviada para{' '}
                            <a href={`mailto:${termo?.controlador?.contato || ''}`} className="text-[#D4AF37] hover:text-[#C5A059]">
                                {termo?.controlador?.contato}
                            </a>.
                        </p>
                    </>
                )}
            </div>

            {/* Termo completo */}
            {verTermo && termo && (
                <div
                    className="fixed inset-0 z-[100] bg-[#0A1128]/80 flex items-center justify-center p-4"
                    onClick={() => setVerTermo(false)}
                    data-testid="modal-termo"
                >
                    <div
                        className="bg-[#FDFBF7] w-full max-w-3xl max-h-[85vh] flex flex-col"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between p-7 border-b border-[#EAE6D9]">
                            <div>
                                <h2 className="font-heading text-2xl text-[#0A1128]">Termo de tratamento de dados</h2>
                                <p className="text-sm text-[#4A4A4A] mt-1">Versão {termo.versao} · {termo.data}</p>
                            </div>
                            <button onClick={() => setVerTermo(false)} className="p-2 text-[#4A4A4A] hover:text-[#0A1128]">
                                <X className="w-6 h-6" strokeWidth={1.5} />
                            </button>
                        </div>
                        <div className="overflow-y-auto p-7">
                            <pre className="whitespace-pre-wrap font-body text-sm text-[#4A4A4A] leading-relaxed">
                                {termo.texto}
                            </pre>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MeusDados;
