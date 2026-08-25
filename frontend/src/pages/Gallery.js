import { useState, useEffect, useCallback, useRef } from 'react';
import api from '../lib/api';
import { toast } from 'sonner';
import {
    Camera, Plus, Trash2, Pencil, X, ChevronLeft, ChevronRight,
    Upload, Check, Loader2, ImageOff
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import fotosGaleria from '../data/fotosGaleria';
import categoriasGaleria, { CATEGORIA_PADRAO, nomeDaCategoria } from '../data/categoriasGaleria';

import { API } from '../lib/api';

// Foto local traz o caminho pronto em `src`; foto do banco e servida pela API.
const photoSrc = (photo) => photo.src || `${API}/gallery/${photo.id}/imagem`;

// Fotos locais nao podem ser editadas nem removidas pelo site.
const ehLocal = (photo) => Boolean(photo.src);

const categoriaDa = (photo) => photo.category || CATEGORIA_PADRAO;

const Gallery = () => {
    const { user } = useAuth();
    const isOwner = user?.role === 'owner';

    const [photos, setPhotos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [semBackend, setSemBackend] = useState(false);
    const [filtro, setFiltro] = useState('todas');

    // Envio de novas fotos
    const [pending, setPending] = useState([]); // { key, file, preview, title, caption }
    const [uploading, setUploading] = useState(false);
    const fileInputRef = useRef(null);

    // Exclusao / edicao
    const [confirmingId, setConfirmingId] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [editDraft, setEditDraft] = useState({ title: '', caption: '', category: CATEGORIA_PADRAO });
    const [savingEdit, setSavingEdit] = useState(false);

    // Visualizador
    const [lightboxIndex, setLightboxIndex] = useState(null);

    const fetchPhotos = useCallback(async () => {
        try {
            const res = await api.get(`${API}/gallery`);
            setPhotos(res.data || []);
            setSemBackend(false);
        } catch (error) {
            // Backend fora do ar: a galeria continua de pe com as fotos locais.
            console.warn('Galeria: backend indisponível, usando as fotos locais.', error?.message);
            setPhotos(fotosGaleria);
            setSemBackend(true);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchPhotos();
    }, [fetchPhotos]);

    // Libera as URLs de preview quando o componente sai de cena
    const pendingRef = useRef(pending);
    useEffect(() => {
        pendingRef.current = pending;
    }, [pending]);
    useEffect(() => {
        return () => {
            pendingRef.current.forEach((item) => URL.revokeObjectURL(item.preview));
        };
    }, []);

    // ---------- Filtro por categoria ----------
    // O visualizador navega dentro do que esta na tela, nao na lista inteira.
    const fotosVisiveis =
        filtro === 'todas' ? photos : photos.filter((p) => categoriaDa(p) === filtro);

    const contagem = photos.reduce((acc, p) => {
        const c = categoriaDa(p);
        acc[c] = (acc[c] || 0) + 1;
        return acc;
    }, {});

    // So mostra as abas que realmente tem foto.
    const abas = [
        { id: 'todas', nome: 'Todas', total: photos.length },
        ...categoriasGaleria
            .filter((c) => contagem[c.id] > 0)
            .map((c) => ({ id: c.id, nome: c.nome, total: contagem[c.id] })),
    ];

    const categoriaAtiva = categoriasGaleria.find((c) => c.id === filtro);

    // ---------- Visualizador (teclado) ----------
    const closeLightbox = useCallback(() => setLightboxIndex(null), []);

    const totalVisiveis = fotosVisiveis.length;

    const showPrev = useCallback(() => {
        setLightboxIndex((i) => (i === null ? null : (i - 1 + totalVisiveis) % totalVisiveis));
    }, [totalVisiveis]);

    const showNext = useCallback(() => {
        setLightboxIndex((i) => (i === null ? null : (i + 1) % totalVisiveis));
    }, [totalVisiveis]);

    useEffect(() => {
        if (lightboxIndex === null) return;
        const onKey = (e) => {
            if (e.key === 'Escape') closeLightbox();
            if (e.key === 'ArrowLeft') showPrev();
            if (e.key === 'ArrowRight') showNext();
        };
        window.addEventListener('keydown', onKey);
        document.body.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('keydown', onKey);
            document.body.style.overflow = '';
        };
    }, [lightboxIndex, closeLightbox, showPrev, showNext]);

    // ---------- Selecao de arquivos ----------
    const trocarFiltro = (id) => {
        setFiltro(id);
        setLightboxIndex(null);
        setConfirmingId(null);
    };

    const handleFilesSelected = (e) => {
        const arquivos = Array.from(e.target.files || []);
        if (!arquivos.length) return;

        const validos = [];
        arquivos.forEach((file) => {
            if (!file.type.startsWith('image/')) {
                toast.error(`"${file.name}" não é uma imagem`);
                return;
            }
            if (file.size > 10 * 1024 * 1024) {
                toast.error(`"${file.name}" passa de 10 MB`);
                return;
            }
            validos.push({
                key: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
                file,
                preview: URL.createObjectURL(file),
                title: file.name.replace(/\.[^.]+$/, ''),
                caption: '',
                category: filtro === 'todas' ? CATEGORIA_PADRAO : filtro,
            });
        });

        if (validos.length) setPending((prev) => [...prev, ...validos]);
        e.target.value = '';
    };

    const updatePending = (key, campo, valor) => {
        setPending((prev) => prev.map((p) => (p.key === key ? { ...p, [campo]: valor } : p)));
    };

    const removePending = (key) => {
        setPending((prev) => {
            const alvo = prev.find((p) => p.key === key);
            if (alvo) URL.revokeObjectURL(alvo.preview);
            return prev.filter((p) => p.key !== key);
        });
    };

    const cancelUpload = () => {
        pending.forEach((item) => URL.revokeObjectURL(item.preview));
        setPending([]);
    };

    // ---------- Envio ----------
    const handleUpload = async () => {
        if (!pending.length) return;
        setUploading(true);

        const enviadas = [];
        const chavesOk = new Set();

        for (const item of pending) {
            const formData = new FormData();
            formData.append('file', item.file);
            formData.append('title', item.title || '');
            formData.append('caption', item.caption || '');
            formData.append('category', item.category || CATEGORIA_PADRAO);
            try {
                const res = await api.post(`${API}/gallery`, formData, { headers: { 'Content-Type': 'multipart/form-data' },
                });
                enviadas.push(res.data);
                chavesOk.add(item.key);
                URL.revokeObjectURL(item.preview);
            } catch (error) {
                const detalhe = error.response?.data?.detail;
                console.error('Erro no envio:', error);
                toast.error(detalhe || `Falha ao enviar "${item.title || item.file.name}"`);
            }
        }

        if (enviadas.length) {
            setPhotos((prev) => [...enviadas, ...prev]);
            toast.success(
                enviadas.length === 1 ? 'Foto adicionada à galeria!' : `${enviadas.length} fotos adicionadas!`
            );
        }

        // Mantem na fila apenas o que falhou, para poder tentar de novo
        setPending((prev) => prev.filter((item) => !chavesOk.has(item.key)));

        setUploading(false);
    };

    // ---------- Exclusao ----------
    const handleDelete = async (id) => {
        try {
            await api.delete(`${API}/gallery/${id}`);
            setPhotos((prev) => prev.filter((p) => p.id !== id));
            setConfirmingId(null);
            if (lightboxIndex !== null) closeLightbox();
            toast.success('Foto removida');
        } catch (error) {
            const detalhe = error.response?.data?.detail;
            toast.error(detalhe || 'Não foi possível remover a foto');
        }
    };

    // ---------- Edicao ----------
    const startEdit = (photo) => {
        setEditingId(photo.id);
        setEditDraft({
            title: photo.title || '',
            caption: photo.caption || '',
            category: categoriaDa(photo),
        });
    };

    const saveEdit = async () => {
        setSavingEdit(true);
        try {
            const res = await api.put(`${API}/gallery/${editingId}`, editDraft);
            setPhotos((prev) => prev.map((p) => (p.id === editingId ? { ...p, ...res.data } : p)));
            setEditingId(null);
            toast.success('Legenda atualizada');
        } catch (error) {
            const detalhe = error.response?.data?.detail;
            toast.error(detalhe || 'Não foi possível salvar');
        } finally {
            setSavingEdit(false);
        }
    };

    const fotoAtual = lightboxIndex !== null ? fotosVisiveis[lightboxIndex] : null;

    return (
        <div className="pt-20 bg-[#F4F1EA] min-h-screen" data-testid="gallery-page">
            {/* Cabecalho */}
            <section className="bg-[#0A1128] py-20" data-testid="gallery-hero">
                <div className="max-w-7xl mx-auto px-6 md:px-12 text-center">
                    <div className="flex items-center justify-center gap-3 mb-6">
                        <div className="h-px w-8 bg-[#D4AF37]" />
                        <p className="text-[#D4AF37] text-xs uppercase tracking-[0.3em] font-medium">
                            Memórias
                        </p>
                        <div className="h-px w-8 bg-[#D4AF37]" />
                    </div>
                    <h1 className="font-heading text-4xl md:text-6xl text-[#FDFBF7] mb-6">
                        Galeria de Fotos
                    </h1>
                    <p className="text-[#FDFBF7]/70 max-w-2xl mx-auto leading-relaxed">
                        Lançamentos, encontros com leitores, bastidores e os momentos que dão
                        vida às histórias da Livraria Ver e Ler.
                    </p>
                </div>
            </section>

            <section className="max-w-7xl mx-auto px-6 md:px-12 py-16">
                {/* Barra do proprietario */}
                {isOwner && !semBackend && (
                    <div className="mb-12" data-testid="gallery-admin-bar">
                        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#D4AF37]/25">
                            <div>
                                <p className="overline mb-1">Área do proprietário</p>
                                <p className="text-sm text-[#4A4A4A]">
                                    {photos.length === 0
                                        ? 'Nenhuma foto publicada ainda.'
                                        : `${photos.length} ${photos.length === 1 ? 'foto publicada' : 'fotos publicadas'}.`}
                                </p>
                            </div>

                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="btn-gold flex items-center gap-2"
                                data-testid="add-photos-btn"
                            >
                                <Plus className="w-4 h-4" strokeWidth={2} />
                                Adicionar fotos
                            </button>

                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/gif"
                                multiple
                                onChange={handleFilesSelected}
                                className="hidden"
                                data-testid="photo-file-input"
                            />
                        </div>

                        {/* Fila de envio */}
                        {pending.length > 0 && (
                            <div className="mt-8 bg-white border border-[#D4AF37]/25 p-6 md:p-8" data-testid="upload-queue">
                                <div className="flex items-center justify-between mb-6">
                                    <h2 className="font-heading text-2xl text-[#0A1128]">
                                        {pending.length === 1
                                            ? '1 foto pronta para enviar'
                                            : `${pending.length} fotos prontas para enviar`}
                                    </h2>
                                    <button
                                        onClick={cancelUpload}
                                        disabled={uploading}
                                        className="text-sm text-[#4A4A4A] hover:text-[#0A1128] transition-colors disabled:opacity-40"
                                    >
                                        Cancelar tudo
                                    </button>
                                </div>

                                <div className="space-y-5">
                                    {pending.map((item) => (
                                        <div
                                            key={item.key}
                                            className="flex flex-col sm:flex-row gap-5 pb-5 border-b border-[#EAE6D9] last:border-0 last:pb-0"
                                        >
                                            <img
                                                src={item.preview}
                                                alt="Pré-visualização"
                                                className="w-full sm:w-28 h-40 sm:h-28 object-cover flex-shrink-0 bg-[#EAE6D9]"
                                            />
                                            <div className="flex-1 space-y-3">
                                                <input
                                                    type="text"
                                                    value={item.title}
                                                    onChange={(e) => updatePending(item.key, 'title', e.target.value)}
                                                    placeholder="Título da foto"
                                                    disabled={uploading}
                                                    className="input-boutique w-full"
                                                />
                                                <input
                                                    type="text"
                                                    value={item.caption}
                                                    onChange={(e) => updatePending(item.key, 'caption', e.target.value)}
                                                    placeholder="Legenda (opcional)"
                                                    disabled={uploading}
                                                    className="input-boutique w-full"
                                                />
                                                <select
                                                    value={item.category}
                                                    onChange={(e) => updatePending(item.key, 'category', e.target.value)}
                                                    disabled={uploading}
                                                    className="input-boutique w-full"
                                                    aria-label="Categoria da foto"
                                                    data-testid={`categoria-${item.key}`}
                                                >
                                                    {categoriasGaleria.map((c) => (
                                                        <option key={c.id} value={c.id}>
                                                            {c.nome}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                            <button
                                                onClick={() => removePending(item.key)}
                                                disabled={uploading}
                                                className="self-start p-2 text-[#4A4A4A] hover:text-[#8B0000] transition-colors disabled:opacity-40"
                                                title="Tirar da fila"
                                            >
                                                <X className="w-5 h-5" strokeWidth={1.5} />
                                            </button>
                                        </div>
                                    ))}
                                </div>

                                <button
                                    onClick={handleUpload}
                                    disabled={uploading}
                                    className="btn-primary mt-8 flex items-center gap-2 disabled:opacity-60"
                                    data-testid="confirm-upload-btn"
                                >
                                    {uploading ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />
                                            Enviando...
                                        </>
                                    ) : (
                                        <>
                                            <Upload className="w-4 h-4" strokeWidth={2} />
                                            {pending.length === 1 ? 'Enviar foto' : `Enviar ${pending.length} fotos`}
                                        </>
                                    )}
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {/* Abas de categoria */}
                {!loading && photos.length > 0 && abas.length > 1 && (
                    <div
                        className="flex flex-wrap items-center gap-3 mb-10 pb-6 border-b border-[#D4AF37]/20"
                        data-testid="gallery-filtros"
                    >
                        {abas.map((aba) => {
                            const ativa = filtro === aba.id;
                            return (
                                <button
                                    key={aba.id}
                                    onClick={() => trocarFiltro(aba.id)}
                                    aria-pressed={ativa}
                                    className={`px-5 py-2 text-sm font-medium tracking-wide transition-colors border ${
                                        ativa
                                            ? 'bg-[#0A1128] text-[#FDFBF7] border-[#0A1128]'
                                            : 'bg-transparent text-[#4A4A4A] border-[#D4AF37]/40 hover:border-[#D4AF37] hover:text-[#0A1128]'
                                    }`}
                                    data-testid={`filtro-${aba.id}`}
                                >
                                    {aba.nome}
                                    <span className={ativa ? 'text-[#D4AF37] ml-2' : 'text-[#4A4A4A]/50 ml-2'}>
                                        {aba.total}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                )}

                {/* Texto da categoria selecionada */}
                {!loading && categoriaAtiva?.texto && (
                    <div className="mb-12 max-w-3xl" data-testid="texto-categoria">
                        {categoriaAtiva.titulo && (
                            <h2 className="font-heading text-2xl md:text-3xl text-[#0A1128] mb-5 leading-tight">
                                {categoriaAtiva.titulo}
                            </h2>
                        )}
                        <div className="pl-6 border-l-2 border-[#D4AF37]/40">
                            <p className="text-[#4A4A4A] text-lg leading-relaxed">
                                {categoriaAtiva.texto}
                            </p>
                        </div>
                    </div>
                )}

                {/* Grade */}
                {loading ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                        {[...Array(8)].map((_, i) => (
                            <div key={i} className="aspect-square bg-[#EAE6D9] animate-pulse" />
                        ))}
                    </div>
                ) : fotosVisiveis.length === 0 ? (
                    <div className="text-center py-24" data-testid="gallery-empty">
                        {photos.length > 0 ? (
                            <>
                                <ImageOff className="w-14 h-14 text-[#D4AF37]/50 mx-auto mb-6" strokeWidth={1} />
                                <h2 className="font-heading text-2xl text-[#0A1128] mb-3">
                                    Nenhuma foto em {nomeDaCategoria(filtro)}
                                </h2>
                                <button
                                    onClick={() => trocarFiltro('todas')}
                                    className="text-[#D4AF37] hover:text-[#C5A059] transition-colors underline underline-offset-4"
                                >
                                    Ver todas as fotos
                                </button>
                            </>
                        ) : (
                            <>
                                <Camera className="w-14 h-14 text-[#D4AF37]/50 mx-auto mb-6" strokeWidth={1} />
                                <h2 className="font-heading text-2xl text-[#0A1128] mb-3">
                                    A galeria ainda está vazia
                                </h2>
                                <p className="text-[#4A4A4A] max-w-md mx-auto">
                                    {isOwner
                                        ? 'Clique em "Adicionar fotos" acima para publicar as primeiras imagens.'
                                        : 'Em breve, as fotos dos nossos encontros e lançamentos aparecerão por aqui.'}
                                </p>
                            </>
                        )}
                    </div>
                ) : (
                    <div
                        className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6"
                        data-testid="gallery-grid"
                    >
                        {fotosVisiveis.map((photo, index) => (
                            <div
                                key={photo.id}
                                className="group relative bg-[#EAE6D9] aspect-square overflow-hidden"
                                data-testid={`gallery-photo-${photo.id}`}
                            >
                                <button
                                    onClick={() => setLightboxIndex(index)}
                                    className="block w-full h-full"
                                    aria-label={photo.title || 'Ampliar foto'}
                                >
                                    <img
                                        src={photoSrc(photo)}
                                        alt={photo.title || 'Foto da galeria'}
                                        loading="lazy"
                                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                                    />
                                </button>

                                {/* Legenda no hover */}
                                {(photo.title || photo.caption) && (
                                    <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0A1128]/90 to-transparent p-4 pt-10 opacity-0 group-hover:opacity-100 transition-opacity">
                                        {photo.title && (
                                            <p className="text-[#FDFBF7] font-medium text-sm line-clamp-1">
                                                {photo.title}
                                            </p>
                                        )}
                                        {photo.caption && (
                                            <p className="text-[#FDFBF7]/70 text-xs line-clamp-2 mt-0.5">
                                                {photo.caption}
                                            </p>
                                        )}
                                    </div>
                                )}

                                {/* Acoes do proprietario */}
                                {isOwner && !ehLocal(photo) && (
                                    <div className="absolute top-3 right-3 flex items-center gap-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                                        {confirmingId === photo.id ? (
                                            <div className="flex items-center gap-1 bg-[#0A1128] px-2 py-1.5">
                                                <span className="text-[#FDFBF7] text-xs mr-1">Remover?</span>
                                                <button
                                                    onClick={() => handleDelete(photo.id)}
                                                    className="p-1 text-[#FDFBF7] hover:text-[#D4AF37] transition-colors"
                                                    title="Confirmar"
                                                    data-testid={`confirm-delete-${photo.id}`}
                                                >
                                                    <Check className="w-4 h-4" strokeWidth={2} />
                                                </button>
                                                <button
                                                    onClick={() => setConfirmingId(null)}
                                                    className="p-1 text-[#FDFBF7]/60 hover:text-[#FDFBF7] transition-colors"
                                                    title="Cancelar"
                                                >
                                                    <X className="w-4 h-4" strokeWidth={2} />
                                                </button>
                                            </div>
                                        ) : (
                                            <>
                                                <button
                                                    onClick={() => startEdit(photo)}
                                                    className="p-2 bg-[#FDFBF7]/90 text-[#0A1128] hover:bg-[#D4AF37] transition-colors"
                                                    title="Editar título e legenda"
                                                    data-testid={`edit-photo-${photo.id}`}
                                                >
                                                    <Pencil className="w-4 h-4" strokeWidth={1.5} />
                                                </button>
                                                <button
                                                    onClick={() => setConfirmingId(photo.id)}
                                                    className="p-2 bg-[#FDFBF7]/90 text-[#8B0000] hover:bg-[#8B0000] hover:text-[#FDFBF7] transition-colors"
                                                    title="Remover foto"
                                                    data-testid={`delete-photo-${photo.id}`}
                                                >
                                                    <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                                                </button>
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* Visualizador ampliado */}
            {fotoAtual && (
                <div
                    className="fixed inset-0 z-[100] bg-[#0A1128]/97 flex items-center justify-center p-4 md:p-10"
                    onClick={closeLightbox}
                    data-testid="gallery-lightbox"
                >
                    <button
                        onClick={closeLightbox}
                        className="absolute top-5 right-5 p-2 text-[#FDFBF7]/70 hover:text-[#D4AF37] transition-colors"
                        aria-label="Fechar"
                    >
                        <X className="w-7 h-7" strokeWidth={1.5} />
                    </button>

                    {totalVisiveis > 1 && (
                        <>
                            <button
                                onClick={(e) => { e.stopPropagation(); showPrev(); }}
                                className="absolute left-3 md:left-8 p-3 text-[#FDFBF7]/70 hover:text-[#D4AF37] transition-colors"
                                aria-label="Foto anterior"
                            >
                                <ChevronLeft className="w-8 h-8" strokeWidth={1.5} />
                            </button>
                            <button
                                onClick={(e) => { e.stopPropagation(); showNext(); }}
                                className="absolute right-3 md:right-8 p-3 text-[#FDFBF7]/70 hover:text-[#D4AF37] transition-colors"
                                aria-label="Próxima foto"
                            >
                                <ChevronRight className="w-8 h-8" strokeWidth={1.5} />
                            </button>
                        </>
                    )}

                    <figure
                        className="max-w-5xl w-full flex flex-col items-center"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <img
                            src={photoSrc(fotoAtual)}
                            alt={fotoAtual.title || 'Foto da galeria'}
                            className="max-h-[75vh] w-auto max-w-full object-contain shadow-2xl"
                        />
                        {(fotoAtual.title || fotoAtual.caption) && (
                            <figcaption className="text-center mt-6 px-4">
                                {fotoAtual.title && (
                                    <p className="font-heading text-xl text-[#FDFBF7]">{fotoAtual.title}</p>
                                )}
                                {fotoAtual.caption && (
                                    <p className="text-[#FDFBF7]/70 text-sm mt-2 max-w-2xl">
                                        {fotoAtual.caption}
                                    </p>
                                )}
                            </figcaption>
                        )}
                        {totalVisiveis > 1 && (
                            <p className="text-[#FDFBF7]/40 text-xs mt-5 tracking-widest">
                                {lightboxIndex + 1} / {totalVisiveis}
                            </p>
                        )}
                    </figure>
                </div>
            )}

            {/* Editar titulo e legenda */}
            {editingId && (
                <div
                    className="fixed inset-0 z-[110] bg-[#0A1128]/80 flex items-center justify-center p-4"
                    onClick={() => !savingEdit && setEditingId(null)}
                    data-testid="edit-photo-modal"
                >
                    <div
                        className="bg-[#FDFBF7] w-full max-w-lg p-8"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h2 className="font-heading text-2xl text-[#0A1128] mb-6">Editar foto</h2>

                        <label className="overline block mb-2">Título</label>
                        <input
                            type="text"
                            value={editDraft.title}
                            onChange={(e) => setEditDraft({ ...editDraft, title: e.target.value })}
                            className="input-boutique w-full mb-5"
                            placeholder="Título da foto"
                        />

                        <label className="overline block mb-2">Legenda</label>
                        <textarea
                            value={editDraft.caption}
                            onChange={(e) => setEditDraft({ ...editDraft, caption: e.target.value })}
                            rows={3}
                            className="input-boutique w-full resize-none"
                            placeholder="Legenda (opcional)"
                        />

                        <label className="overline block mb-2 mt-5">Categoria</label>
                        <select
                            value={editDraft.category}
                            onChange={(e) => setEditDraft({ ...editDraft, category: e.target.value })}
                            className="input-boutique w-full"
                            data-testid="edit-categoria"
                        >
                            {categoriasGaleria.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.nome}
                                </option>
                            ))}
                        </select>

                        <div className="flex items-center gap-4 mt-8">
                            <button
                                onClick={saveEdit}
                                disabled={savingEdit}
                                className="btn-primary flex items-center gap-2 disabled:opacity-60"
                            >
                                {savingEdit ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />
                                        Salvando...
                                    </>
                                ) : (
                                    'Salvar'
                                )}
                            </button>
                            <button
                                onClick={() => setEditingId(null)}
                                disabled={savingEdit}
                                className="text-sm text-[#4A4A4A] hover:text-[#0A1128] transition-colors disabled:opacity-40"
                            >
                                Cancelar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Gallery;
