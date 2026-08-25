import { useState, useEffect, useCallback } from 'react';
import { Navigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
    LayoutDashboard, Users, FileText, BookOpen, ScrollText, ShoppingBag,
    ShieldCheck, Search, RefreshCw, Loader2, Lock, Eye,
    AlertTriangle, Check, X, UserCheck, UserX, Trash2,
    BadgeCheck, ChevronDown, UserPlus, Copy, Star, Download,
    Save, Pencil, KeyRound, Mail, EyeOff,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api, { mensagemDoErro } from '../lib/api';

const ABAS = [
    { id: 'resumo', nome: 'Visão geral', icone: LayoutDashboard },
    { id: 'usuarios', nome: 'Usuários', icone: Users },
    { id: 'manuscritos', nome: 'Manuscritos', icone: FileText },
    { id: 'lojas', nome: 'Livros por loja', icone: BookOpen },
    { id: 'livros', nome: 'Livros', icone: BadgeCheck },
    { id: 'pedidos', nome: 'Pedidos', icone: ShoppingBag },
    { id: 'avaliacoes', nome: 'Avaliações', icone: Star },
    { id: 'seguranca', nome: 'Segurança', icone: ShieldCheck },
    { id: 'auditoria', nome: 'Auditoria', icone: ScrollText },
];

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

const dinheiro = (v) =>
    (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// As chaves de situação vêm do banco como em_analise, owner_approved etc.
// Aqui viram texto de gente.
const ROTULOS = {
    pendente: 'pendente',
    em_analise: 'em análise',
    aceito: 'aceito',
    recusado: 'recusado',
    pago: 'pago',
    enviado: 'enviado',
    cancelado: 'cancelado',
    owner: 'proprietário',
    author: 'autor',
    reader: 'leitor',
};

const rotular = (chave) => ROTULOS[chave] || String(chave).replace(/_/g, ' ');

/** "1 pendente · 1 em análise · 1 aceito" */
const resumirContagem = (mapa) =>
    Object.entries(mapa || {})
        .map(([chave, n]) => `${n} ${rotular(chave)}`)
        .join(' · ') || '—';

/* ---------------------------------------------------------------- */
const Numero = ({ rotulo, valor, detalhe, destaque }) => (
    <div className={`bg-white border p-6 ${destaque ? 'border-[#D4AF37]' : 'border-[#EAE6D9]'}`}>
        <p className="overline mb-3">{rotulo}</p>
        <p className="font-heading text-4xl text-[#0A1128] leading-none">{valor}</p>
        {detalhe && <p className="text-sm text-[#4A4A4A] mt-3">{detalhe}</p>}
    </div>
);

const Secao = ({ titulo, children, acao }) => (
    <div className="mb-12">
        <div className="flex items-center justify-between mb-6">
            <h2 className="font-heading text-2xl text-[#0A1128]">{titulo}</h2>
            {acao}
        </div>
        {children}
    </div>
);

const Barra = ({ valor, total }) => (
    <div className="h-2 bg-[#EAE6D9] w-full">
        <div
            className="h-full bg-[#D4AF37]"
            style={{ width: `${total > 0 ? Math.round((valor / total) * 100) : 0}%` }}
        />
    </div>
);

/* ---------------------------------------------------------------- */
const Painel = () => {
    const { user, loading: carregandoAuth } = useAuth();
    const [aba, setAba] = useState('resumo');

    const [resumo, setResumo] = useState(null);
    const [usuarios, setUsuarios] = useState([]);
    const [manuscritos, setManuscritos] = useState([]);
    const [auditoria, setAuditoria] = useState([]);
    const [livros, setLivros] = useState([]);
    const [pedidos, setPedidos] = useState(null);
    const [avaliacoes, setAvaliacoes] = useState([]);
    const [editandoLivro, setEditandoLivro] = useState(null);
    const [editandoUsuario, setEditandoUsuario] = useState(null);
    // Guarda quem já foi revelado nesta sessão de tela. Some ao recarregar,
    // de propósito: cada olhada é um acesso, e cada acesso é registrado.
    const [revelados, setRevelados] = useState({});
    const [busca, setBusca] = useState('');
    const [ocupado, setOcupado] = useState(null);      // id da linha em processamento
    const [confirmando, setConfirmando] = useState(null);
    const [observacao, setObservacao] = useState({});  // por manuscrito
    const [formAberto, setFormAberto] = useState(false);
    const [novo, setNovo] = useState({ nome: '', email: '', whatsapp: '', papel: 'reader', senha: '' });
    const [criado, setCriado] = useState(null);   // guarda a senha provisória
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState('');

    const ehDono = user?.role === 'owner';

    const carregar = useCallback(async () => {
        if (!ehDono) return;
        setCarregando(true);
        setErro('');
        try {
            const [r, u, m, a, l, p, av] = await Promise.all([
                api.get('/painel/resumo'),
                api.get('/painel/usuarios'),
                api.get('/painel/manuscritos'),
                api.get('/painel/auditoria?limite=200'),
                api.get('/painel/livros'),
                api.get('/painel/pedidos'),
                api.get('/painel/avaliacoes'),
            ]);
            setResumo(r.data);
            setUsuarios(u.data.usuarios || []);
            setManuscritos(m.data.manuscritos || []);
            setAuditoria(a.data.eventos || []);
            setLivros(l.data.livros || []);
            setPedidos(p.data);
            setAvaliacoes(av.data.avaliacoes || []);
        } catch (e) {
            setErro(mensagemDoErro(e, 'Não foi possível carregar o painel.'));
        } finally {
            setCarregando(false);
        }
    }, [ehDono]);

    useEffect(() => {
        carregar();
    }, [carregar]);

    /**
     * Executa uma ação que grava no banco e recarrega o painel.
     * Centralizada para que toda ação tenha o mesmo comportamento:
     * trava o botão, mostra o resultado e traz os dados atualizados.
     */
    const executar = async (chave, requisicao, sucessoPadrao) => {
        setOcupado(chave);
        try {
            const { data } = await requisicao();
            toast.success(data?.mensagem || sucessoPadrao);
            setConfirmando(null);
            await carregar();
        } catch (e) {
            toast.error(mensagemDoErro(e, 'Não foi possível concluir a ação.'));
        } finally {
            setOcupado(null);
        }
    };

    const criarUsuario = async (e) => {
        e.preventDefault();
        setOcupado('novo');
        try {
            const { data } = await api.post('/painel/usuarios', {
                nome: novo.nome.trim(),
                email: novo.email.trim(),
                whatsapp: novo.whatsapp.trim() || null,
                papel: novo.papel,
                senha: novo.senha.trim() || null,
            });
            // A senha provisória aparece UMA vez. Fica na tela até o
            // proprietário fechar, para dar tempo de anotar.
            setCriado(data);
            setNovo({ nome: '', email: '', whatsapp: '', papel: 'reader', senha: '' });
            setFormAberto(false);
            toast.success('Conta criada.');
            await carregar();
        } catch (err) {
            toast.error(mensagemDoErro(err, 'Não foi possível criar a conta.'));
        } finally {
            setOcupado(null);
        }
    };

    const copiar = async (texto) => {
        try {
            await navigator.clipboard.writeText(texto);
            toast.success('Copiado.');
        } catch {
            toast.error('Não consegui copiar. Selecione e copie à mão.');
        }
    };

    const revelar = async (u) => {
        setOcupado(`rv-${u.id}`);
        try {
            const { data } = await api.get(`/painel/usuarios/${u.id}/revelar`);
            setRevelados((r) => ({ ...r, [u.id]: data }));
        } catch (e) {
            toast.error(mensagemDoErro(e, 'Não foi possível revelar.'));
        } finally {
            setOcupado(null);
        }
    };

    const esconder = (u) =>
        setRevelados((r) => {
            const copia = { ...r };
            delete copia[u.id];
            return copia;
        });

    const abrirEdicao = async (u) => {
        setOcupado(`rv-${u.id}`);
        try {
            // A lista vem mascarada. Abrir o formulário com "ma****@gmail.com"
            // salvaria a máscara por cima do e-mail real.
            const inteiro = revelados[u.id] || (await api.get(`/painel/usuarios/${u.id}/revelar`)).data;
            setRevelados((r) => ({ ...r, [u.id]: inteiro }));
            setEditandoUsuario({ id: u.id, nome: inteiro.nome || '', email: inteiro.email || '',
                                 whatsapp: inteiro.whatsapp || '', senha: '', papel: u.papel });
        } catch (e) {
            toast.error(mensagemDoErro(e, 'Não foi possível abrir para edição.'));
        } finally {
            setOcupado(null);
        }
    };

    const salvarUsuario = async (e) => {
        e.preventDefault();
        setOcupado(`eu-${editandoUsuario.id}`);
        try {
            const corpo = {
                nome: editandoUsuario.nome.trim(),
                email: editandoUsuario.email.trim(),
                whatsapp: editandoUsuario.whatsapp.trim(),
            };
            // Senha em branco significa "não mexer", e não "apagar".
            if (editandoUsuario.senha.trim()) corpo.senha = editandoUsuario.senha.trim();

            const { data } = await api.put(`/painel/usuarios/${editandoUsuario.id}`, corpo);
            toast.success(data.mensagem || 'Usuário atualizado.');
            setEditandoUsuario(null);
            await carregar();
        } catch (err) {
            toast.error(mensagemDoErro(err, 'Não foi possível salvar.'));
        } finally {
            setOcupado(null);
        }
    };

    const aprovarUsuario = (u, aprovado) =>
        executar(`u-${u.id}`, () => api.put(`/painel/usuarios/${u.id}/aprovar`, { aprovado }),
                 aprovado ? 'Autor aprovado.' : 'Aprovação suspensa.');

    const mudarPapel = (u, papel) =>
        executar(`p-${u.id}`, () => api.put(`/painel/usuarios/${u.id}/papel`, { papel }),
                 `Perfil alterado para ${rotular(papel)}.`);

    const removerUsuario = (u) =>
        executar(`d-${u.id}`, () => api.delete(`/painel/usuarios/${u.id}`), 'Conta removida.');

    const aprovarLivro = (l, aprovado) =>
        executar(`l-${l.id}`, () => api.put(`/painel/livros/${l.id}/aprovar`, { aprovado }),
                 aprovado ? 'Selo concedido.' : 'Selo retirado.');

    const mudarPedido = (p, status) =>
        executar(`pd-${p.id}`, () => api.put(`/painel/pedidos/${p.id}/status`, { status }),
                 `Pedido marcado como ${status}.`);

    const removerAvaliacao = (a) =>
        executar(`av-${a.id}`, () => api.delete(`/painel/avaliacoes/${a.id}`), 'Avaliação removida.');

    const salvarLivro = (l) =>
        executar(`ed-${l.id}`, () => api.put(`/painel/livros/${l.id}`, {
            title: editandoLivro.title, price: Number(editandoLivro.price),
            genre: editandoLivro.genre,
        }), 'Livro atualizado.').then(() => setEditandoLivro(null));

    const removerLivro = (l) =>
        executar(`rm-${l.id}`, () => api.delete(`/painel/livros/${l.id}`), 'Livro removido.');

    /** O CSV vem do servidor autenticado; por isso não é um link direto. */
    const exportar = async (tipo) => {
        setOcupado(`exp-${tipo}`);
        try {
            const { data } = await api.get(`/painel/exportar/${tipo}`, { responseType: 'blob' });
            const url = URL.createObjectURL(new Blob([data], { type: 'text/csv;charset=utf-8' }));
            const a = document.createElement('a');
            a.href = url;
            a.download = `${tipo}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            toast.success(`${tipo}.csv baixado.`);
        } catch (e) {
            toast.error(mensagemDoErro(e, 'Não foi possível exportar.'));
        } finally {
            setOcupado(null);
        }
    };

    const avaliarManuscrito = (m, status) =>
        executar(`m-${m.id}`, () => api.put(`/painel/manuscritos/${m.id}/status`,
                 { status, observacao: observacao[m.id] ?? null }), 'Manuscrito atualizado.');

    if (carregandoAuth) {
        return (
            <div className="pt-40 pb-40 text-center">
                <Loader2 className="w-8 h-8 text-[#D4AF37] animate-spin mx-auto" />
            </div>
        );
    }

    if (!user) return <Navigate to="/login" replace />;

    if (!ehDono) {
        return (
            <div className="pt-40 pb-40 text-center px-6" data-testid="painel-negado">
                <Lock className="w-14 h-14 text-[#D4AF37]/50 mx-auto mb-6" strokeWidth={1} />
                <h1 className="font-heading text-3xl text-[#0A1128] mb-3">Área restrita</h1>
                <p className="text-[#4A4A4A]">
                    O painel administrativo é exclusivo do proprietário da livraria.
                </p>
            </div>
        );
    }

    const usuariosFiltrados = busca
        ? usuarios.filter((u) =>
              [u.nome, u.email, u.whatsapp]
                  .join(' ')
                  .toLowerCase()
                  .includes(busca.toLowerCase()))
        : usuarios;

    return (
        <div className="pt-20 bg-[#F4F1EA] min-h-screen" data-testid="painel-page">
            {/* Cabeçalho */}
            <section className="bg-[#0A1128] py-14">
                <div className="max-w-7xl mx-auto px-6 md:px-12">
                    <div className="flex flex-wrap items-end justify-between gap-6">
                        <div>
                            <p className="text-[#D4AF37] text-xs uppercase tracking-[0.3em] mb-3">
                                Livraria Ver e Ler
                            </p>
                            <h1 className="font-heading text-4xl md:text-5xl text-[#FDFBF7]">
                                Painel administrativo
                            </h1>
                        </div>
                        <button
                            onClick={carregar}
                            disabled={carregando}
                            className="flex items-center gap-2 text-sm text-[#FDFBF7]/70 hover:text-[#D4AF37] transition-colors disabled:opacity-50"
                            data-testid="btn-atualizar"
                        >
                            <RefreshCw className={`w-4 h-4 ${carregando ? 'animate-spin' : ''}`} />
                            Atualizar
                        </button>
                    </div>
                </div>
            </section>

            {/* Abas */}
            <div className="bg-white border-b border-[#EAE6D9] sticky top-20 z-30">
                <div className="max-w-7xl mx-auto px-6 md:px-12">
                    <div className="flex gap-1 overflow-x-auto">
                        {ABAS.map(({ id, nome, icone: Icone }) => (
                            <button
                                key={id}
                                onClick={() => setAba(id)}
                                className={`flex items-center gap-2 px-5 py-4 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                                    aba === id
                                        ? 'border-[#D4AF37] text-[#0A1128]'
                                        : 'border-transparent text-[#4A4A4A] hover:text-[#0A1128]'
                                }`}
                                data-testid={`aba-${id}`}
                            >
                                <Icone className="w-4 h-4" strokeWidth={1.5} />
                                {nome}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-6 md:px-12 py-12">
                {erro && (
                    <div className="bg-[#8B0000]/10 border border-[#8B0000]/30 p-5 mb-10 flex items-start gap-3" data-testid="painel-erro">
                        <AlertTriangle className="w-5 h-5 text-[#8B0000] flex-shrink-0 mt-0.5" strokeWidth={1.5} />
                        <p className="text-[#8B0000]">{erro}</p>
                    </div>
                )}

                {carregando && !resumo ? (
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                        {[...Array(8)].map((_, i) => (
                            <div key={i} className="h-32 bg-[#EAE6D9] animate-pulse" />
                        ))}
                    </div>
                ) : (
                    <>
                        {/* ---------------- Visão geral ---------------- */}
                        {aba === 'resumo' && resumo && (
                            <div data-testid="painel-resumo">
                                <Secao titulo="Acessos">
                                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                                        <Numero rotulo="Visitas hoje" valor={resumo.acessos.visitas_hoje} destaque />
                                        <Numero rotulo="Visitas no total" valor={resumo.acessos.visitas_total} />
                                        <Numero rotulo="Entradas em contas" valor={resumo.acessos.logins_total} />
                                        <Numero rotulo="Usuários" valor={resumo.usuarios.total}
                                                detalhe={resumirContagem(resumo.usuarios.por_papel)} />
                                    </div>
                                </Secao>

                                <Secao titulo="Páginas mais vistas">
                                    <div className="bg-white border border-[#EAE6D9] p-6 space-y-4">
                                        {resumo.acessos.paginas_mais_vistas.length === 0 ? (
                                            <p className="text-[#4A4A4A] text-sm">Nenhuma visita registrada ainda.</p>
                                        ) : (
                                            resumo.acessos.paginas_mais_vistas.map((p) => (
                                                <div key={p.rota}>
                                                    <div className="flex justify-between text-sm mb-1.5">
                                                        <span className="text-[#0A1128] font-medium">{p.rota}</span>
                                                        <span className="text-[#4A4A4A]">{p.visitas}</span>
                                                    </div>
                                                    <Barra valor={p.visitas} total={resumo.acessos.paginas_mais_vistas[0].visitas} />
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </Secao>

                                <Secao titulo="Acervo e pedidos">
                                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                                        <Numero rotulo="Livros" valor={resumo.acervo.livros_total}
                                                detalhe={`${resumo.acervo.livros_aprovados} com selo do autor`} />
                                        <Numero rotulo="Lojas de autores" valor={resumo.acervo.lojas.length} />
                                        <Numero rotulo="Manuscritos" valor={resumo.manuscritos.total}
                                                detalhe={resumirContagem(resumo.manuscritos.por_status)} />
                                        <Numero rotulo="Faturamento" valor={dinheiro(resumo.pedidos.faturamento)}
                                                detalhe={`${resumo.pedidos.total} pedidos`} destaque />
                                    </div>
                                </Secao>

                                <Secao titulo="Conformidade com a LGPD">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <Numero rotulo="Consentimento registrado"
                                                valor={resumo.usuarios.com_consentimento_lgpd}
                                                detalhe={`de ${resumo.usuarios.total} usuários`} destaque />
                                        <Numero rotulo="Sem consentimento"
                                                valor={resumo.usuarios.sem_consentimento_lgpd}
                                                detalhe={resumo.usuarios.sem_consentimento_lgpd === 0
                                                    ? 'Toda a base está em conformidade'
                                                    : 'Contas anteriores ao termo'} />
                                    </div>
                                </Secao>
                            </div>
                        )}

                        {/* ---------------- Usuários ---------------- */}
                        {aba === 'usuarios' && (
                            <div data-testid="painel-usuarios">
                                <Secao
                                    titulo={`Usuários (${usuariosFiltrados.length})`}
                                    acao={
                                        <div className="flex items-center gap-4">
                                            <div className="relative">
                                                <Search className="w-4 h-4 text-[#4A4A4A] absolute left-3 top-1/2 -translate-y-1/2" />
                                                <input
                                                    value={busca}
                                                    onChange={(e) => setBusca(e.target.value)}
                                                    placeholder="Nome, e-mail ou WhatsApp"
                                                    className="input-boutique pl-10 w-64"
                                                    data-testid="busca-usuarios"
                                                />
                                            </div>
                                            <button
                                                onClick={() => exportar('usuarios')}
                                                disabled={ocupado === 'exp-usuarios'}
                                                className="flex items-center gap-2 text-sm text-[#4A4A4A] hover:text-[#0A1128] transition-colors whitespace-nowrap disabled:opacity-50"
                                                title="O arquivo sai com os dados mascarados"
                                                data-testid="exportar-usuarios"
                                            >
                                                <Download className="w-4 h-4" strokeWidth={1.5} />
                                                Exportar CSV
                                            </button>
                                            <button
                                                onClick={() => setFormAberto(!formAberto)}
                                                className="btn-gold flex items-center gap-2 whitespace-nowrap"
                                                data-testid="btn-novo-usuario"
                                            >
                                                <UserPlus className="w-4 h-4" strokeWidth={2} />
                                                Cadastrar
                                            </button>
                                        </div>
                                    }
                                >
                                    {/* Senha provisória — some só quando o dono fecha */}
                                    {criado?.senha_provisoria && (
                                        <div className="bg-white border-2 border-[#D4AF37] p-7 mb-8" data-testid="senha-provisoria">
                                            <div className="flex items-start justify-between gap-5 mb-5">
                                                <div>
                                                    <p className="overline mb-1">Conta criada</p>
                                                    <h3 className="font-heading text-xl text-[#0A1128]">
                                                        {criado.nome} · {criado.email}
                                                    </h3>
                                                </div>
                                                <button
                                                    onClick={() => setCriado(null)}
                                                    className="p-1 text-[#4A4A4A] hover:text-[#0A1128]"
                                                    aria-label="Fechar"
                                                    data-testid="fechar-senha"
                                                >
                                                    <X className="w-5 h-5" strokeWidth={1.5} />
                                                </button>
                                            </div>
                                            <p className="text-sm text-[#4A4A4A] mb-3">Senha provisória:</p>
                                            <div className="flex items-center gap-3 mb-5">
                                                <code className="flex-1 bg-[#F4F1EA] px-5 py-4 text-xl text-[#0A1128] tracking-wide break-all">
                                                    {criado.senha_provisoria}
                                                </code>
                                                <button
                                                    onClick={() => copiar(criado.senha_provisoria)}
                                                    className="p-4 border border-[#D4AF37] text-[#C5A059] hover:bg-[#D4AF37] hover:text-[#0A1128] transition-colors"
                                                    title="Copiar"
                                                    data-testid="copiar-senha"
                                                >
                                                    <Copy className="w-5 h-5" strokeWidth={1.5} />
                                                </button>
                                            </div>
                                            <p className="text-sm text-[#8B0000] leading-relaxed">{criado.aviso}</p>
                                        </div>
                                    )}

                                    {/* Formulário de cadastro */}
                                    {formAberto && (
                                        <form onSubmit={criarUsuario} className="bg-white border border-[#D4AF37]/30 p-7 mb-8" data-testid="form-novo-usuario">
                                            <h3 className="font-heading text-xl text-[#0A1128] mb-6">Cadastrar usuário</h3>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                                <div>
                                                    <label className="overline block mb-2">Nome *</label>
                                                    <input
                                                        value={novo.nome}
                                                        onChange={(e) => setNovo({ ...novo, nome: e.target.value })}
                                                        className="input-boutique w-full" required minLength={2} maxLength={120}
                                                        placeholder="Nome completo" data-testid="novo-nome"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="overline block mb-2">E-mail *</label>
                                                    <input
                                                        type="email" value={novo.email}
                                                        onChange={(e) => setNovo({ ...novo, email: e.target.value })}
                                                        className="input-boutique w-full" required
                                                        placeholder="pessoa@email.com" data-testid="novo-email"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="overline block mb-2">WhatsApp</label>
                                                    <input
                                                        type="tel" value={novo.whatsapp}
                                                        onChange={(e) => setNovo({ ...novo, whatsapp: e.target.value })}
                                                        className="input-boutique w-full" maxLength={25}
                                                        placeholder="+55 51 99999-8888" data-testid="novo-whatsapp"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="overline block mb-2">Perfil</label>
                                                    <select
                                                        value={novo.papel}
                                                        onChange={(e) => setNovo({ ...novo, papel: e.target.value })}
                                                        className="input-boutique w-full" data-testid="novo-papel"
                                                    >
                                                        <option value="reader">Leitor</option>
                                                        <option value="author">Autor</option>
                                                        <option value="owner">Proprietário</option>
                                                    </select>
                                                </div>
                                                <div className="md:col-span-2">
                                                    <label className="overline block mb-2">Senha</label>
                                                    <input
                                                        type="text" value={novo.senha}
                                                        onChange={(e) => setNovo({ ...novo, senha: e.target.value })}
                                                        className="input-boutique w-full" maxLength={128}
                                                        placeholder="Deixe em branco para o sistema gerar uma provisória"
                                                        data-testid="novo-senha"
                                                    />
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-4 mt-7">
                                                <button
                                                    type="submit" disabled={ocupado === 'novo'}
                                                    className="btn-primary flex items-center gap-2 disabled:opacity-60"
                                                    data-testid="salvar-novo-usuario"
                                                >
                                                    {ocupado === 'novo'
                                                        ? <><Loader2 className="w-4 h-4 animate-spin" />Criando...</>
                                                        : <><UserPlus className="w-4 h-4" strokeWidth={2} />Criar conta</>}
                                                </button>
                                                <button
                                                    type="button" onClick={() => setFormAberto(false)}
                                                    className="text-sm text-[#4A4A4A] hover:text-[#0A1128] transition-colors"
                                                >
                                                    Cancelar
                                                </button>
                                            </div>

                                            <p className="text-xs text-[#4A4A4A] mt-6 leading-relaxed">
                                                Quem é cadastrado por aqui fica com o consentimento LGPD pendente —
                                                ninguém pode aceitar o termo no lugar da outra pessoa. Ela aceita
                                                no primeiro acesso, na página Meus dados.
                                            </p>
                                        </form>
                                    )}
                                    <div className="bg-white border border-[#EAE6D9] overflow-x-auto">
                                        <table className="w-full text-sm">
                                            <thead>
                                                <tr className="border-b border-[#EAE6D9] text-left">
                                                    {['Nome', 'E-mail', 'WhatsApp', 'Perfil', 'Acessos', 'Último acesso', 'LGPD', 'Ações'].map((c) => (
                                                        <th key={c} className="px-5 py-4 overline font-medium whitespace-nowrap">{c}</th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {usuariosFiltrados.length === 0 ? (
                                                    <tr><td colSpan={8} className="px-5 py-12 text-center text-[#4A4A4A]">
                                                        Nenhum usuário encontrado.
                                                    </td></tr>
                                                ) : usuariosFiltrados.map((u) => (
                                                    <tr key={u.id} className="border-b border-[#EAE6D9] last:border-0 hover:bg-[#F4F1EA]/60">
                                                        <td className="px-5 py-4 text-[#0A1128] font-medium whitespace-nowrap">{(revelados[u.id]?.nome) || u.nome || '—'}</td>
                                                        <td className="px-5 py-4 text-[#4A4A4A] whitespace-nowrap">{(revelados[u.id]?.email) || u.email || '—'}</td>
                                                        <td className="px-5 py-4 text-[#4A4A4A] whitespace-nowrap">{(revelados[u.id]?.whatsapp) || u.whatsapp || '—'}</td>
                                                        <td className="px-5 py-4">
                                                            <div className="relative inline-block">
                                                                <select
                                                                    value={u.papel}
                                                                    onChange={(e) => mudarPapel(u, e.target.value)}
                                                                    disabled={ocupado === `p-${u.id}`}
                                                                    className="appearance-none pl-2.5 pr-7 py-1 bg-[#EAE6D9] text-[#0A1128] text-xs cursor-pointer disabled:opacity-50"
                                                                    aria-label={`Perfil de ${u.nome}`}
                                                                    data-testid={`papel-${u.id}`}
                                                                >
                                                                    <option value="reader">leitor</option>
                                                                    <option value="author">autor</option>
                                                                    <option value="owner">proprietário</option>
                                                                </select>
                                                                <ChevronDown className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-[#4A4A4A]" />
                                                            </div>
                                                        </td>
                                                        <td className="px-5 py-4 text-[#0A1128] font-medium">{u.acessos}</td>
                                                        <td className="px-5 py-4 text-[#4A4A4A] whitespace-nowrap">{formatarData(u.ultimo_acesso)}</td>
                                                        <td className="px-5 py-4">
                                                            {u.lgpd_aceito ? (
                                                                <span className="inline-flex items-center gap-1.5 text-[#2D6A4F]" title={`Versão ${u.lgpd_versao} em ${formatarData(u.lgpd_em)}`}>
                                                                    <Check className="w-4 h-4" strokeWidth={2} />v{u.lgpd_versao}
                                                                </span>
                                                            ) : (
                                                                <span className="text-[#8B0000]">pendente</span>
                                                            )}
                                                        </td>
                                                        <td className="px-5 py-4">
                                                            {confirmando === `d-${u.id}` ? (
                                                                <div className="flex items-center gap-2 whitespace-nowrap">
                                                                    <span className="text-xs text-[#8B0000]">Apagar dados?</span>
                                                                    <button
                                                                        onClick={() => removerUsuario(u)}
                                                                        disabled={ocupado === `d-${u.id}`}
                                                                        className="p-1.5 bg-[#8B0000] text-[#FDFBF7] disabled:opacity-50"
                                                                        title="Confirmar remoção"
                                                                        data-testid={`confirmar-remover-${u.id}`}
                                                                    >
                                                                        {ocupado === `d-${u.id}`
                                                                            ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                                            : <Check className="w-3.5 h-3.5" strokeWidth={2} />}
                                                                    </button>
                                                                    <button
                                                                        onClick={() => setConfirmando(null)}
                                                                        className="p-1.5 text-[#4A4A4A] hover:text-[#0A1128]"
                                                                        title="Cancelar"
                                                                    >
                                                                        <X className="w-3.5 h-3.5" strokeWidth={2} />
                                                                    </button>
                                                                </div>
                                                            ) : (
                                                                <div className="flex items-center gap-2">
                                                                    {u.papel === 'author' && (
                                                                        <button
                                                                            onClick={() => aprovarUsuario(u, !u.aprovado)}
                                                                            disabled={ocupado === `u-${u.id}`}
                                                                            className={`p-1.5 border transition-colors disabled:opacity-50 ${
                                                                                u.aprovado
                                                                                    ? 'border-[#2D6A4F] text-[#2D6A4F] hover:bg-[#2D6A4F] hover:text-[#FDFBF7]'
                                                                                    : 'border-[#D4AF37] text-[#C5A059] hover:bg-[#D4AF37] hover:text-[#0A1128]'
                                                                            }`}
                                                                            title={u.aprovado ? 'Suspender aprovação' : 'Aprovar autor'}
                                                                            data-testid={`aprovar-${u.id}`}
                                                                        >
                                                                            {ocupado === `u-${u.id}`
                                                                                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                                                : u.aprovado
                                                                                    ? <UserCheck className="w-3.5 h-3.5" strokeWidth={1.5} />
                                                                                    : <UserX className="w-3.5 h-3.5" strokeWidth={1.5} />}
                                                                        </button>
                                                                    )}
                                                                    <button
                                                                        onClick={() => (revelados[u.id] ? esconder(u) : revelar(u))}
                                                                        disabled={ocupado === `rv-${u.id}`}
                                                                        className={`p-1.5 border transition-colors disabled:opacity-50 ${
                                                                            revelados[u.id]
                                                                                ? 'border-[#0A1128] bg-[#0A1128] text-[#FDFBF7]'
                                                                                : 'border-[#4A4A4A]/40 text-[#4A4A4A] hover:border-[#0A1128] hover:text-[#0A1128]'
                                                                        }`}
                                                                        title={revelados[u.id]
                                                                            ? 'Voltar a mascarar'
                                                                            : 'Ver os dados completos — este acesso fica na auditoria'}
                                                                        data-testid={`revelar-${u.id}`}
                                                                    >
                                                                        {ocupado === `rv-${u.id}`
                                                                            ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                                            : revelados[u.id]
                                                                                ? <EyeOff className="w-3.5 h-3.5" strokeWidth={1.5} />
                                                                                : <Eye className="w-3.5 h-3.5" strokeWidth={1.5} />}
                                                                    </button>
                                                                    <button
                                                                        onClick={() => abrirEdicao(u)}
                                                                        className="p-1.5 border border-[#D4AF37]/50 text-[#4A4A4A] hover:bg-[#D4AF37] hover:text-[#0A1128] transition-colors"
                                                                        title="Editar nome, e-mail, WhatsApp e senha"
                                                                        data-testid={`editar-usuario-${u.id}`}
                                                                    >
                                                                        <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                                                                    </button>
                                                                    {u.papel !== 'owner' && (
                                                                        <button
                                                                            onClick={() => setConfirmando(`d-${u.id}`)}
                                                                            className="p-1.5 border border-[#8B0000]/40 text-[#8B0000] hover:bg-[#8B0000] hover:text-[#FDFBF7] transition-colors"
                                                                            title="Remover conta e dados pessoais"
                                                                            data-testid={`remover-${u.id}`}
                                                                        >
                                                                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                    <div className="mt-5 bg-white border border-[#EAE6D9] p-5">
                                        <p className="text-xs text-[#4A4A4A] flex items-start gap-2 leading-relaxed mb-3">
                                            <Lock className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" strokeWidth={1.5} />
                                            <span>
                                                Nome, e-mail e WhatsApp ficam <strong>cifrados no banco</strong> e
                                                aparecem <strong>mascarados</strong> aqui. É o princípio da
                                                necessidade da LGPD (art. 6º, III): para administrar a livraria,
                                                ver “Maria C. N.” basta.
                                            </span>
                                        </p>
                                        <p className="text-xs text-[#4A4A4A] flex items-start gap-2 leading-relaxed">
                                            <Eye className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" strokeWidth={1.5} />
                                            <span>
                                                O olho revela os dados de uma pessoa quando você realmente precisar
                                                — para ligar, cobrar, conferir. <strong>Cada revelação fica na
                                                aba Auditoria</strong>, como manda o art. 37. Isso protege você
                                                também: mostra que o acesso teve motivo e hora.
                                            </span>
                                        </p>
                                    </div>
                                </Secao>
                            </div>
                        )}

                        {/* ---------------- Editar usuário ---------------- */}
                        {editandoUsuario && (
                            <div
                                className="fixed inset-0 z-[110] bg-[#0A1128]/80 flex items-center justify-center p-4"
                                onClick={() => ocupado !== `eu-${editandoUsuario.id}` && setEditandoUsuario(null)}
                                data-testid="modal-editar-usuario"
                            >
                                <form
                                    onSubmit={salvarUsuario}
                                    onClick={(e) => e.stopPropagation()}
                                    className="bg-[#FDFBF7] w-full max-w-lg p-8 max-h-[88vh] overflow-y-auto"
                                >
                                    <div className="flex items-start justify-between gap-4 mb-7">
                                        <div>
                                            <p className="overline mb-1">Editar conta</p>
                                            <h2 className="font-heading text-2xl text-[#0A1128]">
                                                {editandoUsuario.nome || 'Usuário'}
                                            </h2>
                                        </div>
                                        <button type="button" onClick={() => setEditandoUsuario(null)}
                                            className="p-1 text-[#4A4A4A] hover:text-[#0A1128]" aria-label="Fechar">
                                            <X className="w-5 h-5" strokeWidth={1.5} />
                                        </button>
                                    </div>

                                    <label className="overline block mb-2">Nome</label>
                                    <input
                                        value={editandoUsuario.nome}
                                        onChange={(e) => setEditandoUsuario({ ...editandoUsuario, nome: e.target.value })}
                                        className="input-boutique w-full mb-5" minLength={2} maxLength={120} required
                                        data-testid="editar-nome"
                                    />

                                    <label className="overline mb-2 flex items-center gap-2">
                                        <Mail className="w-3.5 h-3.5" strokeWidth={1.5} />E-mail
                                    </label>
                                    <input
                                        type="email" value={editandoUsuario.email}
                                        onChange={(e) => setEditandoUsuario({ ...editandoUsuario, email: e.target.value })}
                                        className="input-boutique w-full mb-2" required
                                        data-testid="editar-email"
                                    />
                                    <p className="text-xs text-[#4A4A4A] mb-5">
                                        Trocar o e-mail muda também o login desta pessoa.
                                    </p>

                                    <label className="overline block mb-2">WhatsApp</label>
                                    <input
                                        type="tel" value={editandoUsuario.whatsapp}
                                        onChange={(e) => setEditandoUsuario({ ...editandoUsuario, whatsapp: e.target.value })}
                                        className="input-boutique w-full mb-5" maxLength={25}
                                        placeholder="+55 51 99999-8888" data-testid="editar-whatsapp"
                                    />

                                    <label className="overline mb-2 flex items-center gap-2">
                                        <KeyRound className="w-3.5 h-3.5" strokeWidth={1.5} />Nova senha
                                    </label>
                                    <input
                                        type="text" value={editandoUsuario.senha}
                                        onChange={(e) => setEditandoUsuario({ ...editandoUsuario, senha: e.target.value })}
                                        className="input-boutique w-full mb-2" maxLength={128}
                                        placeholder="Deixe em branco para não mexer na senha"
                                        data-testid="editar-senha"
                                    />
                                    <p className="text-xs text-[#4A4A4A] mb-6">
                                        Você não precisa saber a senha atual. Ao definir uma nova, avise a
                                        pessoa — ela não recebe aviso automático.
                                    </p>

                                    <div className="flex items-center gap-4">
                                        <button type="submit" disabled={ocupado === `eu-${editandoUsuario.id}`}
                                            className="btn-primary flex items-center gap-2 disabled:opacity-60"
                                            data-testid="salvar-usuario">
                                            {ocupado === `eu-${editandoUsuario.id}`
                                                ? <><Loader2 className="w-4 h-4 animate-spin" />Salvando...</>
                                                : <><Save className="w-4 h-4" strokeWidth={1.5} />Salvar</>}
                                        </button>
                                        <button type="button" onClick={() => setEditandoUsuario(null)}
                                            className="text-sm text-[#4A4A4A] hover:text-[#0A1128] transition-colors">
                                            Cancelar
                                        </button>
                                    </div>
                                </form>
                            </div>
                        )}

                        {/* ---------------- Manuscritos ---------------- */}
                        {aba === 'manuscritos' && (
                            <div data-testid="painel-manuscritos">
                                <Secao titulo={`Manuscritos recebidos (${manuscritos.length})`}>
                                    {manuscritos.length === 0 ? (
                                        <div className="bg-white border border-[#EAE6D9] p-12 text-center text-[#4A4A4A]">
                                            Nenhum manuscrito recebido ainda.
                                        </div>
                                    ) : (
                                        <div className="space-y-5">
                                            {manuscritos.map((m) => (
                                                <div key={m.id} className="bg-white border border-[#EAE6D9] p-6">
                                                    <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                                                        <div>
                                                            <h3 className="font-heading text-xl text-[#0A1128] mb-1">{m.title}</h3>
                                                            <p className="text-sm text-[#4A4A4A]">
                                                                {m.autor_nome || 'Autor desconhecido'}
                                                                {m.autor_email && <> · {m.autor_email}</>}
                                                                {m.autor_whatsapp && <> · {m.autor_whatsapp}</>}
                                                            </p>
                                                        </div>
                                                        <span className="px-3 py-1 bg-[#EAE6D9] text-[#0A1128] text-xs whitespace-nowrap">
                                                            {rotular(m.status || 'pendente')}
                                                        </span>
                                                    </div>
                                                    {m.synopsis && (
                                                        <p className="text-[#4A4A4A] leading-relaxed mb-4">{m.synopsis}</p>
                                                    )}
                                                    <div className="flex flex-wrap items-center gap-5 text-sm mb-6">
                                                        <span className="text-[#4A4A4A]">Enviado em {formatarData(m.created_at)}</span>
                                                        {m.avaliado_em && (
                                                            <span className="text-[#4A4A4A]">Avaliado em {formatarData(m.avaliado_em)}</span>
                                                        )}
                                                        {m.manuscript_url && (
                                                            <a href={`${process.env.REACT_APP_BACKEND_URL}/api/files/${m.manuscript_url}`}
                                                               target="_blank" rel="noopener noreferrer"
                                                               className="text-[#D4AF37] hover:text-[#C5A059] inline-flex items-center gap-1.5">
                                                                <Eye className="w-4 h-4" strokeWidth={1.5} />Abrir arquivo
                                                            </a>
                                                        )}
                                                    </div>

                                                    {/* Decisão sobre o manuscrito */}
                                                    <div className="border-t border-[#EAE6D9] pt-6">
                                                        <textarea
                                                            value={observacao[m.id] ?? m.observacao ?? ''}
                                                            onChange={(e) => setObservacao({ ...observacao, [m.id]: e.target.value })}
                                                            placeholder="Observação para o autor (opcional) — vai junto com o aviso"
                                                            rows={2}
                                                            className="input-boutique w-full resize-none mb-4"
                                                            data-testid={`observacao-${m.id}`}
                                                        />
                                                        <div className="flex flex-wrap items-center gap-3">
                                                            {[
                                                                ['pendente', 'Voltar para a fila', 'border-[#4A4A4A]/40 text-[#4A4A4A] hover:bg-[#4A4A4A] hover:text-[#FDFBF7]'],
                                                                ['em_analise', 'Em análise', 'border-[#C5A059] text-[#C5A059] hover:bg-[#C5A059] hover:text-[#FDFBF7]'],
                                                                ['aceito', 'Aceitar', 'border-[#2D6A4F] text-[#2D6A4F] hover:bg-[#2D6A4F] hover:text-[#FDFBF7]'],
                                                                ['recusado', 'Recusar', 'border-[#8B0000] text-[#8B0000] hover:bg-[#8B0000] hover:text-[#FDFBF7]'],
                                                            ].map(([valor, texto, cor]) => (
                                                                <button
                                                                    key={valor}
                                                                    onClick={() => avaliarManuscrito(m, valor)}
                                                                    disabled={ocupado === `m-${m.id}` || (m.status || 'pendente') === valor}
                                                                    className={`px-4 py-2 border text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${cor}`}
                                                                    data-testid={`manuscrito-${m.id}-${valor}`}
                                                                >
                                                                    {ocupado === `m-${m.id}` ? '...' : texto}
                                                                </button>
                                                            ))}
                                                        </div>
                                                        <p className="text-xs text-[#4A4A4A] mt-4">
                                                            O autor recebe um aviso na conta dele a cada mudança.
                                                        </p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </Secao>
                            </div>
                        )}

                        {/* ---------------- Livros por loja ---------------- */}
                        {aba === 'lojas' && resumo && (
                            <div data-testid="painel-lojas">
                                <Secao titulo={`Livros por loja (${resumo.acervo.lojas.length})`}>
                                    <div className="bg-white border border-[#EAE6D9] overflow-x-auto">
                                        <table className="w-full text-sm">
                                            <thead>
                                                <tr className="border-b border-[#EAE6D9] text-left">
                                                    {['Loja / autor', 'Títulos', 'Com selo', 'Valor somado', ''].map((c, i) => (
                                                        <th key={i} className="px-5 py-4 overline font-medium">{c}</th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {resumo.acervo.lojas.length === 0 ? (
                                                    <tr><td colSpan={5} className="px-5 py-12 text-center text-[#4A4A4A]">
                                                        Nenhum livro cadastrado.
                                                    </td></tr>
                                                ) : resumo.acervo.lojas.map((l) => (
                                                    <tr key={l.loja} className="border-b border-[#EAE6D9] last:border-0">
                                                        <td className="px-5 py-4 text-[#0A1128] font-medium">{l.loja}</td>
                                                        <td className="px-5 py-4 text-[#0A1128]">{l.titulos}</td>
                                                        <td className="px-5 py-4 text-[#4A4A4A]">{l.aprovados}</td>
                                                        <td className="px-5 py-4 text-[#4A4A4A]">{dinheiro(l.valor_total)}</td>
                                                        <td className="px-5 py-4 w-1/3">
                                                            <Barra valor={l.titulos} total={resumo.acervo.lojas[0].titulos} />
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </Secao>
                            </div>
                        )}

                        {/* ---------------- Aprovar livros ---------------- */}
                        {aba === 'livros' && (
                            <div data-testid="painel-livros">
                                <Secao
                                    titulo={`Livros no acervo (${livros.length})`}
                                    acao={
                                        <button onClick={() => exportar('livros')} disabled={ocupado === 'exp-livros'}
                                            className="flex items-center gap-2 text-sm text-[#4A4A4A] hover:text-[#0A1128] transition-colors disabled:opacity-50"
                                            data-testid="exportar-livros">
                                            <Download className="w-4 h-4" strokeWidth={1.5} />Exportar CSV
                                        </button>
                                    }
                                >
                                    <p className="text-sm text-[#4A4A4A] mb-6 leading-relaxed max-w-2xl">
                                        O selo do autor é o que libera o livro na vitrine pública. Sem ele, o
                                        título fica visível apenas para o próprio autor.
                                    </p>
                                    {livros.length === 0 ? (
                                        <div className="bg-white border border-[#EAE6D9] p-12 text-center text-[#4A4A4A]">
                                            Nenhum livro cadastrado ainda.
                                        </div>
                                    ) : (
                                        <div className="bg-white border border-[#EAE6D9] overflow-x-auto">
                                            <table className="w-full text-sm">
                                                <thead>
                                                    <tr className="border-b border-[#EAE6D9] text-left">
                                                        {['Título', 'Autor', 'Gênero', 'Preço', 'Selo', ''].map((c, i) => (
                                                            <th key={i} className="px-5 py-4 overline font-medium whitespace-nowrap">{c}</th>
                                                        ))}
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {livros.map((l) => {
                                                        const emEdicao = editandoLivro?.id === l.id;
                                                        return (
                                                        <tr key={l.id} className="border-b border-[#EAE6D9] last:border-0 hover:bg-[#F4F1EA]/60">
                                                            {emEdicao ? (
                                                                <>
                                                                    <td className="px-5 py-3">
                                                                        <input value={editandoLivro.title}
                                                                            onChange={(e) => setEditandoLivro({ ...editandoLivro, title: e.target.value })}
                                                                            className="input-boutique w-full" data-testid={`edit-titulo-${l.id}`} />
                                                                    </td>
                                                                    <td className="px-5 py-3 text-[#4A4A4A] whitespace-nowrap">{l.author_name || '—'}</td>
                                                                    <td className="px-5 py-3">
                                                                        <input value={editandoLivro.genre}
                                                                            onChange={(e) => setEditandoLivro({ ...editandoLivro, genre: e.target.value })}
                                                                            className="input-boutique w-full" data-testid={`edit-genero-${l.id}`} />
                                                                    </td>
                                                                    <td className="px-5 py-3">
                                                                        <input type="number" step="0.01" min="0" value={editandoLivro.price}
                                                                            onChange={(e) => setEditandoLivro({ ...editandoLivro, price: e.target.value })}
                                                                            className="input-boutique w-24" data-testid={`edit-preco-${l.id}`} />
                                                                    </td>
                                                                    <td className="px-5 py-3" colSpan={2}>
                                                                        <div className="flex items-center gap-2">
                                                                            <button onClick={() => salvarLivro(l)} disabled={ocupado === `ed-${l.id}`}
                                                                                className="px-4 py-2 bg-[#0A1128] text-[#FDFBF7] text-sm font-medium flex items-center gap-2 disabled:opacity-50"
                                                                                data-testid={`salvar-livro-${l.id}`}>
                                                                                {ocupado === `ed-${l.id}`
                                                                                    ? <Loader2 className="w-4 h-4 animate-spin" />
                                                                                    : <Save className="w-4 h-4" strokeWidth={1.5} />}
                                                                                Salvar
                                                                            </button>
                                                                            <button onClick={() => setEditandoLivro(null)}
                                                                                className="text-sm text-[#4A4A4A] hover:text-[#0A1128] px-2">
                                                                                Cancelar
                                                                            </button>
                                                                        </div>
                                                                    </td>
                                                                </>
                                                            ) : (
                                                                <>
                                                            <td className="px-5 py-4 text-[#0A1128] font-medium">{l.title}</td>
                                                            <td className="px-5 py-4 text-[#4A4A4A] whitespace-nowrap">{l.author_name || '—'}</td>
                                                            <td className="px-5 py-4 text-[#4A4A4A]">{l.genre || '—'}</td>
                                                            <td className="px-5 py-4 text-[#4A4A4A] whitespace-nowrap">{dinheiro(l.price)}</td>
                                                            <td className="px-5 py-4">
                                                                {l.owner_approved ? (
                                                                    <span className="inline-flex items-center gap-1.5 text-[#2D6A4F] whitespace-nowrap">
                                                                        <BadgeCheck className="w-4 h-4" strokeWidth={1.5} />com selo
                                                                    </span>
                                                                ) : (
                                                                    <span className="text-[#C5A059] whitespace-nowrap">sem selo</span>
                                                                )}
                                                            </td>
                                                            <td className="px-5 py-4">
                                                                {confirmando === `rm-${l.id}` ? (
                                                                    <div className="flex items-center gap-2 whitespace-nowrap">
                                                                        <span className="text-xs text-[#8B0000]">Remover o livro?</span>
                                                                        <button onClick={() => removerLivro(l)} disabled={ocupado === `rm-${l.id}`}
                                                                            className="p-2 bg-[#8B0000] text-[#FDFBF7] disabled:opacity-50"
                                                                            data-testid={`confirmar-remover-livro-${l.id}`}>
                                                                            {ocupado === `rm-${l.id}`
                                                                                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                                                : <Check className="w-3.5 h-3.5" strokeWidth={2} />}
                                                                        </button>
                                                                        <button onClick={() => setConfirmando(null)} className="p-2 text-[#4A4A4A] hover:text-[#0A1128]">
                                                                            <X className="w-3.5 h-3.5" strokeWidth={2} />
                                                                        </button>
                                                                    </div>
                                                                ) : (
                                                                    <div className="flex items-center gap-2 whitespace-nowrap">
                                                                        <button
                                                                            onClick={() => aprovarLivro(l, !l.owner_approved)}
                                                                            disabled={ocupado === `l-${l.id}`}
                                                                            className={`px-4 py-2 border text-sm font-medium transition-colors disabled:opacity-50 ${
                                                                                l.owner_approved
                                                                                    ? 'border-[#8B0000]/40 text-[#8B0000] hover:bg-[#8B0000] hover:text-[#FDFBF7]'
                                                                                    : 'border-[#D4AF37] text-[#C5A059] hover:bg-[#D4AF37] hover:text-[#0A1128]'
                                                                            }`}
                                                                            data-testid={`selo-${l.id}`}
                                                                        >
                                                                            {ocupado === `l-${l.id}`
                                                                                ? '...'
                                                                                : l.owner_approved ? 'Retirar selo' : 'Conceder selo'}
                                                                        </button>
                                                                        <button
                                                                            onClick={() => setEditandoLivro({ id: l.id, title: l.title || '', genre: l.genre || '', price: l.price ?? 0 })}
                                                                            className="p-2 border border-[#D4AF37]/50 text-[#4A4A4A] hover:bg-[#D4AF37] hover:text-[#0A1128] transition-colors"
                                                                            title="Editar título, gênero e preço"
                                                                            data-testid={`editar-livro-${l.id}`}>
                                                                            <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                                                                        </button>
                                                                        <button
                                                                            onClick={() => setConfirmando(`rm-${l.id}`)}
                                                                            className="p-2 border border-[#8B0000]/40 text-[#8B0000] hover:bg-[#8B0000] hover:text-[#FDFBF7] transition-colors"
                                                                            title="Remover o livro do acervo"
                                                                            data-testid={`remover-livro-${l.id}`}>
                                                                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                                                                        </button>
                                                                    </div>
                                                                )}
                                                            </td>
                                                                </>
                                                            )}
                                                        </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </Secao>
                            </div>
                        )}

                        {/* ---------------- Pedidos ---------------- */}
                        {aba === 'pedidos' && pedidos && (
                            <div data-testid="painel-pedidos">
                                <Secao
                                    titulo={`Pedidos (${pedidos.total})`}
                                    acao={
                                        <button onClick={() => exportar('pedidos')} disabled={ocupado === 'exp-pedidos'}
                                            className="flex items-center gap-2 text-sm text-[#4A4A4A] hover:text-[#0A1128] transition-colors disabled:opacity-50"
                                            data-testid="exportar-pedidos">
                                            <Download className="w-4 h-4" strokeWidth={1.5} />Exportar CSV
                                        </button>
                                    }
                                >
                                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                                        <Numero rotulo="Faturamento" valor={dinheiro(pedidos.faturamento)}
                                                detalhe="cancelados fora da conta" destaque />
                                        <Numero rotulo="Pedidos" valor={pedidos.total} />
                                    </div>

                                    {pedidos.pedidos.length === 0 ? (
                                        <div className="bg-white border border-[#EAE6D9] p-12 text-center text-[#4A4A4A]">
                                            Nenhum pedido ainda.
                                        </div>
                                    ) : (
                                        <div className="space-y-5">
                                            {pedidos.pedidos.map((p) => (
                                                <div key={p.id} className="bg-white border border-[#EAE6D9] p-6" data-testid={`pedido-${p.id}`}>
                                                    <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
                                                        <div>
                                                            <h3 className="font-heading text-xl text-[#0A1128] mb-1">
                                                                {dinheiro(p.total)}
                                                                <span className="text-sm text-[#4A4A4A] font-body ml-3">
                                                                    {p.quantidade} {p.quantidade === 1 ? 'item' : 'itens'}
                                                                </span>
                                                            </h3>
                                                            <p className="text-sm text-[#4A4A4A]">
                                                                {p.comprador.nome}
                                                                {p.comprador.email && <> · {p.comprador.email}</>}
                                                                {p.comprador.whatsapp && <> · {p.comprador.whatsapp}</>}
                                                            </p>
                                                        </div>
                                                        <span className={`px-3 py-1 text-xs whitespace-nowrap ${
                                                            p.status === 'cancelado' ? 'bg-[#8B0000]/10 text-[#8B0000]'
                                                            : p.status === 'entregue' ? 'bg-[#2D6A4F]/10 text-[#2D6A4F]'
                                                            : 'bg-[#EAE6D9] text-[#0A1128]'}`}>
                                                            {p.status}
                                                        </span>
                                                    </div>

                                                    <ul className="text-sm text-[#4A4A4A] mb-5 space-y-1">
                                                        {(p.itens || []).map((i, n) => (
                                                            <li key={n}>
                                                                {i.quantity || 1}× {i.title || i.book_id} — {dinheiro(i.price)}
                                                            </li>
                                                        ))}
                                                    </ul>

                                                    <div className="border-t border-[#EAE6D9] pt-5">
                                                        <p className="text-sm text-[#4A4A4A] mb-3">
                                                            Feito em {formatarData(p.criado_em)}
                                                        </p>
                                                        <div className="flex flex-wrap items-center gap-3">
                                                            {pedidos.situacoes.map((s) => (
                                                                <button key={s}
                                                                    onClick={() => mudarPedido(p, s)}
                                                                    disabled={ocupado === `pd-${p.id}` || p.status === s}
                                                                    className={`px-4 py-2 border text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                                                                        s === 'cancelado'
                                                                            ? 'border-[#8B0000] text-[#8B0000] hover:bg-[#8B0000] hover:text-[#FDFBF7]'
                                                                            : 'border-[#D4AF37] text-[#C5A059] hover:bg-[#D4AF37] hover:text-[#0A1128]'}`}
                                                                    data-testid={`pedido-${p.id}-${s}`}>
                                                                    {ocupado === `pd-${p.id}` ? '...' : rotular(s)}
                                                                </button>
                                                            ))}
                                                        </div>
                                                        <p className="text-xs text-[#4A4A4A] mt-4">
                                                            O comprador recebe um aviso na conta a cada mudança.
                                                        </p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </Secao>
                            </div>
                        )}

                        {/* ---------------- Avaliações ---------------- */}
                        {aba === 'avaliacoes' && (
                            <div data-testid="painel-avaliacoes">
                                <Secao titulo={`Avaliações (${avaliacoes.length})`}>
                                    <p className="text-sm text-[#4A4A4A] mb-6 max-w-2xl leading-relaxed">
                                        Remover uma avaliação recalcula a nota do livro na hora. Use para
                                        conteúdo ofensivo ou fora de contexto — não para nota baixa honesta.
                                    </p>
                                    {avaliacoes.length === 0 ? (
                                        <div className="bg-white border border-[#EAE6D9] p-12 text-center text-[#4A4A4A]">
                                            Nenhuma avaliação escrita ainda.
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {avaliacoes.map((a) => (
                                                <div key={a.id} className="bg-white border border-[#EAE6D9] p-6 flex flex-wrap items-start justify-between gap-5"
                                                     data-testid={`avaliacao-${a.id}`}>
                                                    <div className="flex-1 min-w-[260px]">
                                                        <div className="flex items-center gap-3 mb-2">
                                                            <span className="flex" aria-label={`${a.nota} de 5`}>
                                                                {[1, 2, 3, 4, 5].map((n) => (
                                                                    <Star key={n} className={`w-4 h-4 ${n <= a.nota ? 'text-[#D4AF37]' : 'text-[#EAE6D9]'}`}
                                                                          strokeWidth={1.5} />
                                                                ))}
                                                            </span>
                                                            <span className="text-sm text-[#0A1128] font-medium">{a.livro}</span>
                                                        </div>
                                                        <p className="text-[#4A4A4A] leading-relaxed mb-2">{a.comentario}</p>
                                                        <p className="text-xs text-[#4A4A4A]">
                                                            {a.autor_da_resenha} · {formatarData(a.criado_em)}
                                                        </p>
                                                    </div>
                                                    {confirmando === `av-${a.id}` ? (
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-xs text-[#8B0000]">Remover?</span>
                                                            <button onClick={() => removerAvaliacao(a)} disabled={ocupado === `av-${a.id}`}
                                                                className="p-2 bg-[#8B0000] text-[#FDFBF7] disabled:opacity-50"
                                                                data-testid={`confirmar-avaliacao-${a.id}`}>
                                                                {ocupado === `av-${a.id}` ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" strokeWidth={2} />}
                                                            </button>
                                                            <button onClick={() => setConfirmando(null)} className="p-2 text-[#4A4A4A] hover:text-[#0A1128]">
                                                                <X className="w-4 h-4" strokeWidth={2} />
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <button onClick={() => setConfirmando(`av-${a.id}`)}
                                                            className="p-2 border border-[#8B0000]/40 text-[#8B0000] hover:bg-[#8B0000] hover:text-[#FDFBF7] transition-colors"
                                                            title="Remover avaliação" data-testid={`remover-avaliacao-${a.id}`}>
                                                            <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                                                        </button>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </Secao>
                            </div>
                        )}

                        {/* ---------------- Segurança ---------------- */}
                        {aba === 'seguranca' && resumo && (
                            <div data-testid="painel-seguranca">
                                <Secao titulo="Criptografia dos dados pessoais">
                                    <div className="bg-white border border-[#D4AF37] p-8">
                                        <div className="flex items-start gap-4 mb-7">
                                            <ShieldCheck className="w-8 h-8 text-[#D4AF37] flex-shrink-0" strokeWidth={1.5} />
                                            <div>
                                                <h3 className="font-heading text-2xl text-[#0A1128] mb-1">
                                                    {resumo.seguranca.criptografia.algoritmo}
                                                </h3>
                                                <p className="text-sm text-[#4A4A4A]">
                                                    {resumo.seguranca.criptografia.kem} — {resumo.seguranca.criptografia.kem_padrao}
                                                </p>
                                            </div>
                                        </div>
                                        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-4 text-sm">
                                            {[
                                                ['Campos cifrados', resumo.seguranca.campos_cifrados.join(', ')],
                                                ['Senha', resumo.seguranca.senha],
                                                ['Cifra dos dados', resumo.seguranca.criptografia.cifra],
                                                ['Resistente a quântico', resumo.seguranca.criptografia.pos_quantico ? 'Sim' : 'Não'],
                                            ].map(([k, v]) => (
                                                <div key={k} className="flex justify-between gap-4 border-b border-[#EAE6D9] pb-3">
                                                    <dt className="text-[#4A4A4A]">{k}</dt>
                                                    <dd className="text-[#0A1128] font-medium text-right">{v}</dd>
                                                </div>
                                            ))}
                                        </dl>
                                    </div>
                                </Secao>

                                <Secao titulo="Defesas da aplicação">
                                    <div className="bg-white border border-[#EAE6D9] p-8">
                                        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-4 text-sm">
                                            {[
                                                ['HTTPS', resumo.seguranca.https ? 'Ativo' : 'Desligado (desenvolvimento)'],
                                                ['Cookies', `httponly · samesite=${resumo.seguranca.cookies.samesite}${resumo.seguranca.cookies.secure ? ' · secure' : ''}`],
                                                ['Proteção CSRF', resumo.seguranca.csrf],
                                                ['Limite por IP', resumo.seguranca.limite_geral],
                                                ['Limite de login', resumo.seguranca.limite_login],
                                                ['Trava de conta', resumo.seguranca.trava_login],
                                                ['Senha mínima', `${resumo.seguranca.senha_minima} caracteres`],
                                                ['Termo LGPD', `versão ${resumo.seguranca.termo_lgpd}`],
                                            ].map(([k, v]) => (
                                                <div key={k} className="flex justify-between gap-4 border-b border-[#EAE6D9] pb-3">
                                                    <dt className="text-[#4A4A4A]">{k}</dt>
                                                    <dd className="text-[#0A1128] font-medium text-right">{v}</dd>
                                                </div>
                                            ))}
                                        </dl>

                                        {!resumo.seguranca.https && (
                                            <div className="mt-7 flex items-start gap-3 bg-[#F4F1EA] p-5">
                                                <AlertTriangle className="w-5 h-5 text-[#C5A059] flex-shrink-0 mt-0.5" strokeWidth={1.5} />
                                                <p className="text-sm text-[#4A4A4A] leading-relaxed">
                                                    O site está em modo de desenvolvimento, sem HTTPS. Ao publicar,
                                                    defina <code className="text-[#0A1128]">HTTPS=true</code> no arquivo{' '}
                                                    <code className="text-[#0A1128]">backend/.env</code> para ativar cookies
                                                    Secure, SameSite estrito e HSTS.
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </Secao>

                                <Secao titulo="Cabeçalhos enviados ao navegador">
                                    <div className="bg-white border border-[#EAE6D9] p-8">
                                        <div className="flex flex-wrap gap-2">
                                            {resumo.seguranca.cabecalhos.map((c) => (
                                                <span key={c} className="px-3 py-1.5 bg-[#EAE6D9] text-[#0A1128] text-xs">{c}</span>
                                            ))}
                                        </div>
                                    </div>
                                </Secao>
                            </div>
                        )}

                        {/* ---------------- Auditoria ---------------- */}
                        {aba === 'auditoria' && (
                            <div data-testid="painel-auditoria">
                                <Secao titulo={`Eventos de segurança (${auditoria.length})`}>
                                    {auditoria.length === 0 ? (
                                        <div className="bg-white border border-[#EAE6D9] p-12 text-center text-[#4A4A4A]">
                                            Nenhum evento registrado ainda.
                                        </div>
                                    ) : (
                                        <div className="bg-white border border-[#EAE6D9] overflow-x-auto">
                                            <table className="w-full text-sm">
                                                <thead>
                                                    <tr className="border-b border-[#EAE6D9] text-left">
                                                        {['Quando', 'Evento', 'IP', 'Detalhe'].map((c) => (
                                                            <th key={c} className="px-5 py-4 overline font-medium">{c}</th>
                                                        ))}
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {auditoria.map((e, i) => (
                                                        <tr key={i} className="border-b border-[#EAE6D9] last:border-0">
                                                            <td className="px-5 py-3 text-[#4A4A4A] whitespace-nowrap">{formatarData(e.em)}</td>
                                                            <td className="px-5 py-3">
                                                                <span className={`px-2.5 py-1 text-xs ${
                                                                    String(e.evento).includes('falhou') || String(e.evento).includes('recusado') || String(e.evento).includes('bloqueado')
                                                                        ? 'bg-[#8B0000]/10 text-[#8B0000]'
                                                                        : 'bg-[#EAE6D9] text-[#0A1128]'
                                                                }`}>{e.evento}</span>
                                                            </td>
                                                            <td className="px-5 py-3 text-[#4A4A4A] whitespace-nowrap">{e.ip || '—'}</td>
                                                            <td className="px-5 py-3 text-[#4A4A4A]">
                                                                {e.detalhe && Object.keys(e.detalhe).length > 0
                                                                    ? Object.entries(e.detalhe).map(([k, v]) =>
                                                                        `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`).join(' · ')
                                                                    : '—'}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                    <p className="text-xs text-[#4A4A4A] mt-4">
                                        A trilha de auditoria guarda e-mails mascarados, nunca em claro.
                                    </p>
                                </Secao>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default Painel;
