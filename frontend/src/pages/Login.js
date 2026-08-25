import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, User, Mail, Lock, UserPlus, Phone, X, FileText, Loader2, KeyRound, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../contexts/AuthContext';
import api, { mensagemDoErro } from '../lib/api';
import { avaliarSenha, forcaSenha, rotuloDaForca, TAMANHO_MINIMO } from '../lib/forcaSenha';

const Login = () => {
    // 'entrar' | 'criar' | 'trocar'
    const [modo, setModo] = useState('entrar');
    const isLogin = modo === 'entrar';
    const trocandoSenha = modo === 'trocar';
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [aceite, setAceite] = useState(false);
    const [verTermo, setVerTermo] = useState(false);
    const [termo, setTermo] = useState(null);
    const [formData, setFormData] = useState({
        email: '', password: '', name: '', whatsapp: '', role: 'reader',
    });
    const [senhaNova, setSenhaNova] = useState('');
    const [sucesso, setSucesso] = useState('');

    const { login, register } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        if (modo !== 'criar' || termo) return;
        api.get('/lgpd/termo').then(({ data }) => setTermo(data)).catch(() => {});
    }, [modo, termo]);

    // No cadastro a senha avaliada é a do campo principal; na troca, a nova.
    const senhaAvaliada = trocandoSenha ? senhaNova : formData.password;
    const nota = forcaSenha(senhaAvaliada);
    const rotulo = rotuloDaForca(nota);
    const veredito = avaliarSenha(senhaAvaliada, formData.email, formData.name);
    const mostrarMedidor = !isLogin;
    const mostrarAvisoSenha = mostrarMedidor && senhaAvaliada.length > 0 && !veredito.aceita;

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (trocandoSenha) {
            if (!veredito.aceita) {
                toast.error(veredito.motivo);
                return;
            }
            setLoading(true);
            try {
                const { data } = await api.post('/auth/trocar-senha', {
                    email: formData.email,
                    senha_atual: formData.password,
                    senha_nova: senhaNova,
                });
                toast.success(data.mensagem || 'Senha alterada com sucesso.');
                // Volta para a tela de entrada com a confirmação à vista e o
                // e-mail já preenchido: falta só digitar a senha nova.
                setModo('entrar');
                setSenhaNova('');
                setFormData((f) => ({ ...f, password: '' }));
                setSucesso(data.mensagem || 'Senha alterada com sucesso.');
            } catch (error) {
                toast.error(mensagemDoErro(error, 'Não foi possível trocar a senha.'));
            } finally {
                setLoading(false);
            }
            return;
        }

        if (!isLogin) {
            if (!veredito.aceita) {
                toast.error(veredito.motivo);
                return;
            }
            if (!aceite) {
                toast.error('É preciso aceitar o termo de tratamento de dados.');
                return;
            }
        }

        setLoading(true);
        try {
            if (isLogin) {
                await login(formData.email, formData.password);
                toast.success('Login realizado com sucesso!');
            } else {
                await register({ ...formData, aceiteLgpd: aceite });
                toast.success('Conta criada com sucesso!');
            }
            navigate('/');
        } catch (error) {
            toast.error(mensagemDoErro(error, 'Não foi possível concluir. Tente novamente.'));
        } finally {
            setLoading(false);
        }
    };

    const irPara = (novoModo) => {
        setModo(novoModo);
        setAceite(false);
        setSucesso('');
        setSenhaNova('');
        setFormData((f) => ({ ...f, password: '' }));
    };

    return (
        <div className="min-h-screen pt-20 flex items-center justify-center bg-[#F4F1EA] py-12" data-testid="login-page">
            <div className="w-full max-w-md mx-6">
                <div className="bg-white p-8 md:p-12 border border-[#D4AF37]/20">
                    <div className="text-center mb-8">
                        <img
                            src="https://customer-assets.emergentagent.com/job_author-marketplace-8/artifacts/vvyjps96_image.png"
                            alt="Livraria Ver e Ler"
                            className="h-16 mx-auto mb-6"
                        />
                        <h1 className="font-heading text-3xl text-[#0A1128] mb-2">
                            {trocandoSenha ? 'Mudar a senha' : isLogin ? 'Bem-vindo de volta' : 'Criar Conta'}
                        </h1>
                        <p className="text-[#4A4A4A]">
                            {trocandoSenha
                                ? 'Informe a senha atual e escolha uma nova'
                                : isLogin
                                    ? 'Entre para acessar sua conta'
                                    : 'Junte-se à nossa comunidade literária'}
                        </p>
                    </div>

                    {sucesso && (
                        <div
                            className="bg-[#2D6A4F]/10 border border-[#2D6A4F] p-5 mb-7 flex items-start gap-3"
                            role="status"
                            data-testid="senha-alterada"
                        >
                            <CheckCircle2 className="w-5 h-5 text-[#2D6A4F] flex-shrink-0 mt-0.5" strokeWidth={1.5} />
                            <div>
                                <p className="text-[#2D6A4F] font-medium">{sucesso}</p>
                                <p className="text-sm text-[#4A4A4A] mt-1 leading-relaxed">
                                    Agora entre com a senha nova.
                                </p>
                            </div>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">
                        {modo === 'criar' && (
                            <div>
                                <label className="block text-sm text-[#4A4A4A] mb-2">Nome</label>
                                <div className="relative">
                                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#4A4A4A]" strokeWidth={1.5} />
                                    <input
                                        type="text"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        className="w-full pl-12 pr-4 py-3 border border-[#D4AF37]/20 focus:border-[#D4AF37] focus:outline-none"
                                        placeholder="Seu nome completo"
                                        required={!isLogin}
                                        minLength={2}
                                        maxLength={120}
                                        data-testid="name-input"
                                    />
                                </div>
                            </div>
                        )}

                        <div>
                            <label className="block text-sm text-[#4A4A4A] mb-2">Email</label>
                            <div className="relative">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#4A4A4A]" strokeWidth={1.5} />
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    className="w-full pl-12 pr-4 py-3 border border-[#D4AF37]/20 focus:border-[#D4AF37] focus:outline-none"
                                    placeholder="seu@email.com"
                                    required
                                    autoComplete={isLogin ? 'username' : 'email'}
                                    data-testid="email-input"
                                />
                            </div>
                        </div>

                        {modo === 'criar' && (
                            <div>
                                <label className="block text-sm text-[#4A4A4A] mb-2">
                                    WhatsApp <span className="text-[#4A4A4A]/60">(opcional)</span>
                                </label>
                                <div className="relative">
                                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#4A4A4A]" strokeWidth={1.5} />
                                    <input
                                        type="tel"
                                        value={formData.whatsapp}
                                        onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                                        className="w-full pl-12 pr-4 py-3 border border-[#D4AF37]/20 focus:border-[#D4AF37] focus:outline-none"
                                        placeholder="+55 51 99999-8888"
                                        maxLength={25}
                                        data-testid="whatsapp-input"
                                    />
                                </div>
                            </div>
                        )}

                        <div>
                            <label className="block text-sm text-[#4A4A4A] mb-2">
                                {trocandoSenha ? 'Senha atual' : 'Senha'}
                            </label>
                            <div className="relative">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#4A4A4A]" strokeWidth={1.5} />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={formData.password}
                                    onChange={(e) => { setSucesso(''); setFormData({ ...formData, password: e.target.value }); }}
                                    className="w-full pl-12 pr-12 py-3 border border-[#D4AF37]/20 focus:border-[#D4AF37] focus:outline-none"
                                    placeholder="••••••••"
                                    required
                                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                                    data-testid="password-input"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#4A4A4A]"
                                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                                >
                                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                </button>
                            </div>

                            {trocandoSenha && (
                                <div className="mt-6">
                                    <label className="block text-sm text-[#4A4A4A] mb-2 flex items-center gap-2">
                                        <KeyRound className="w-4 h-4" strokeWidth={1.5} />
                                        Nova senha
                                    </label>
                                    <div className="relative">
                                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#4A4A4A]" strokeWidth={1.5} />
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            value={senhaNova}
                                            onChange={(e) => setSenhaNova(e.target.value)}
                                            className="w-full pl-12 pr-4 py-3 border border-[#D4AF37]/20 focus:border-[#D4AF37] focus:outline-none"
                                            placeholder="••••••••"
                                            required
                                            autoComplete="new-password"
                                            data-testid="senha-nova-input"
                                        />
                                    </div>
                                </div>
                            )}

                            {mostrarMedidor && (
                                <div className="mt-3" data-testid="forca-senha">
                                    <div className="h-1.5 bg-[#EAE6D9] w-full">
                                        <div
                                            className="h-full transition-all duration-300"
                                            style={{ width: `${nota}%`, backgroundColor: rotulo.cor }}
                                        />
                                    </div>
                                    <div className="flex justify-between items-start gap-3 mt-2">
                                        <p className="text-xs" style={{ color: rotulo.cor }}>
                                            {senhaAvaliada ? rotulo.texto : `Mínimo de ${TAMANHO_MINIMO} caracteres`}
                                        </p>
                                        {mostrarAvisoSenha && (
                                            <p className="text-xs text-[#8B0000] text-right flex-1" data-testid="aviso-senha">
                                                {veredito.motivo}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        {modo === 'criar' && (
                            <div>
                                <label className="block text-sm text-[#4A4A4A] mb-2">Tipo de Conta</label>
                                <div className="flex gap-4">
                                    {[['reader', 'Leitor'], ['author', 'Autor']].map(([valor, texto]) => (
                                        <label key={valor} className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="radio"
                                                name="role"
                                                value={valor}
                                                checked={formData.role === valor}
                                                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                                className="accent-[#D4AF37]"
                                            />
                                            <span className="text-[#0A1128]">{texto}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Aceite LGPD */}
                        {modo === 'criar' && (
                            <div className="bg-[#F4F1EA] border border-[#D4AF37]/20 p-5" data-testid="bloco-lgpd">
                                <label className="flex items-start gap-3 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={aceite}
                                        onChange={(e) => setAceite(e.target.checked)}
                                        className="accent-[#D4AF37] mt-1 w-4 h-4 flex-shrink-0"
                                        data-testid="aceite-lgpd"
                                    />
                                    <span className="text-sm text-[#4A4A4A] leading-relaxed">
                                        Li e aceito o{' '}
                                        <button
                                            type="button"
                                            onClick={(e) => { e.preventDefault(); setVerTermo(true); }}
                                            className="text-[#D4AF37] hover:underline font-medium"
                                            data-testid="link-termo"
                                        >
                                            termo de tratamento de dados
                                        </button>
                                        {termo?.versao && <span className="text-[#4A4A4A]/60"> (versão {termo.versao})</span>}.
                                    </span>
                                </label>
                                {termo?.resumo && (
                                    <p className="text-xs text-[#4A4A4A]/80 leading-relaxed mt-3 pl-7">
                                        {termo.resumo}
                                    </p>
                                )}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading
                                || (modo === 'criar' && (!aceite || !veredito.aceita))
                                || (trocandoSenha && !veredito.aceita)}
                            className="w-full btn-gold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                            data-testid="submit-btn"
                        >
                            {loading ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                                <>
                                    {trocandoSenha ? <KeyRound className="w-5 h-5" />
                                        : isLogin ? <User className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
                                    {trocandoSenha ? 'Mudar a senha' : isLogin ? 'Entrar' : 'Criar Conta'}
                                </>
                            )}
                        </button>
                    </form>

                    <div className="mt-8 text-center space-y-3">
                        {trocandoSenha ? (
                            <button
                                onClick={() => irPara('entrar')}
                                className="text-[#D4AF37] font-medium hover:underline inline-flex items-center gap-2"
                                data-testid="voltar-entrar"
                            >
                                <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
                                Voltar para entrar
                            </button>
                        ) : (
                            <>
                                <p className="text-[#4A4A4A]">
                                    {isLogin ? 'Não tem uma conta?' : 'Já tem uma conta?'}
                                    <button
                                        onClick={() => irPara(isLogin ? 'criar' : 'entrar')}
                                        className="ml-2 text-[#D4AF37] font-medium hover:underline"
                                        data-testid="toggle-auth-btn"
                                    >
                                        {isLogin ? 'Criar conta' : 'Entrar'}
                                    </button>
                                </p>
                                {isLogin && (
                                    <p>
                                        <button
                                            onClick={() => irPara('trocar')}
                                            className="text-sm text-[#4A4A4A] hover:text-[#0A1128] transition-colors inline-flex items-center gap-2"
                                            data-testid="link-trocar-senha"
                                        >
                                            <KeyRound className="w-4 h-4" strokeWidth={1.5} />
                                            Mudar a senha
                                        </button>
                                    </p>
                                )}
                            </>
                        )}
                    </div>

                    {trocandoSenha && (
                        <p className="text-xs text-[#4A4A4A] mt-6 leading-relaxed text-center">
                            Esqueceu a senha por completo? Peça ao proprietário da livraria para
                            gerar uma provisória — por segurança, o site não envia senha por e-mail.
                        </p>
                    )}
                </div>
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
                            <div className="flex items-center gap-3">
                                <FileText className="w-5 h-5 text-[#D4AF37]" strokeWidth={1.5} />
                                <div>
                                    <h2 className="font-heading text-xl text-[#0A1128]">
                                        Termo de tratamento de dados
                                    </h2>
                                    <p className="text-sm text-[#4A4A4A]">Versão {termo.versao} · {termo.data}</p>
                                </div>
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
                        <div className="p-6 border-t border-[#EAE6D9] flex items-center gap-4">
                            <button
                                onClick={() => { setAceite(true); setVerTermo(false); }}
                                className="btn-primary"
                                data-testid="aceitar-no-modal"
                            >
                                Li e aceito
                            </button>
                            <button onClick={() => setVerTermo(false)} className="text-sm text-[#4A4A4A] hover:text-[#0A1128]">
                                Fechar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Login;
