import React, { useState, useEffect } from 'react';
import { ExternalLink, Heart, MessageCircle, Play, ShieldCheck, Sparkles } from 'lucide-react';
import { InstagramIcon } from '@/presentation/components/shared/icons/InstagramIcon';
import { SOCIAL_LINKS } from '@/constants/social';

import imgTeam from '@/assets/bjj_team_group.png';
import imgSparring from '@/assets/bjj_adults_sparring.png';
import imgKids from '@/assets/bjj_kids_class.png';

interface InstagramPost {
  id: string;
  type: 'image' | 'video';
  mediaUrl: string;
  caption: string;
  permalink: string;
  likes: number;
  comments: number;
  dateStr: string;
}

interface InstagramFeedProps {
  logoSFBJJ: string;
}

export const InstagramFeed: React.FC<InstagramFeedProps> = ({ logoSFBJJ }) => {
  const fallbackPosts: InstagramPost[] = [
    {
      id: 'post-1',
      type: 'image',
      mediaUrl: imgTeam,
      caption: 'Cerimônia de graduação e entrega de faixas na Sagrada Família BJJ! Parabéns a todos os guerreiros pela constância no tatame. Oss! 🥋',
      permalink: SOCIAL_LINKS.INSTAGRAM_URL,
      likes: 142,
      comments: 18,
      dateStr: 'Destaque'
    },
    {
      id: 'post-2',
      type: 'video',
      mediaUrl: imgSparring,
      caption: 'Treino duro, mente blindada. Sparrings da turma adulta com muito refino técnico e respeito mútuo. #myfaithismyshield #artesuave',
      permalink: SOCIAL_LINKS.INSTAGRAM_URL,
      likes: 189,
      comments: 24,
      dateStr: 'Treino Adulto'
    },
    {
      id: 'post-3',
      type: 'image',
      mediaUrl: imgKids,
      caption: 'Nossa turma Kids aprendendo disciplina, autocontrole e camaradagem desde cedo. O futuro da arte suave começa aqui! 🛡️',
      permalink: SOCIAL_LINKS.INSTAGRAM_URL,
      likes: 165,
      comments: 12,
      dateStr: 'Turma Kids'
    },
    {
      id: 'post-4',
      type: 'image',
      mediaUrl: imgTeam,
      caption: 'Família reunida no dojo! Disciplina, fé e perseverança em cada rola. Venha fazer parte do nosso time em Brasília. 🥋',
      permalink: SOCIAL_LINKS.INSTAGRAM_URL,
      likes: 210,
      comments: 31,
      dateStr: 'Comunidade'
    }
  ];

  const [posts, setPosts] = useState<InstagramPost[]>(fallbackPosts);
  const [profilePic, setProfilePic] = useState<string>(logoSFBJJ);
  const [followers, setFollowers] = useState<number | null>(null);

  useEffect(() => {
    const feedUrl =
      import.meta.env.VITE_INSTAGRAM_FEED_URL ||
      (import.meta.env.VITE_BEHOLD_FEED_ID
        ? `https://feeds.behold.so/${import.meta.env.VITE_BEHOLD_FEED_ID}`
        : SOCIAL_LINKS.BEHOLD_FEED_URL);
    if (!feedUrl) return;

    let isMounted = true;
    async function loadRemoteFeed() {
      try {
        const res = await fetch(feedUrl);
        if (!res.ok) throw new Error('Falha ao carregar feed externo');
        const data = await res.json();
        
        if (isMounted) {
          if (data?.profilePictureUrl) {
            setProfilePic(data.profilePictureUrl);
          }
          if (typeof data?.followersCount === 'number') {
            setFollowers(data.followersCount);
          }
        }

        const rawList = Array.isArray(data)
          ? data
          : Array.isArray(data?.posts)
          ? data.posts
          : Array.isArray(data?.data)
          ? data.data
          : [];

        if (isMounted && rawList.length > 0) {
          const mapped: InstagramPost[] = rawList.slice(0, 4).map((item: any) => {
            const isVideo = item.mediaType === 'VIDEO' || item.media_type === 'VIDEO';
            const mediaUrl =
              item.sizes?.large?.mediaUrl ||
              item.sizes?.medium?.mediaUrl ||
              item.mediaUrl ||
              item.media_url ||
              item.thumbnail_url ||
              imgTeam;

            return {
              id: String(item.id || Math.random()),
              type: isVideo ? 'video' : 'image',
              mediaUrl,
              caption: item.caption || item.text || '',
              permalink: item.permalink || item.url || SOCIAL_LINKS.INSTAGRAM_URL,
              likes: item.likeCount ?? item.like_count ?? 120,
              comments: item.commentsCount ?? item.comments_count ?? 15,
              dateStr: item.timestamp
                ? new Date(item.timestamp).toLocaleDateString('pt-BR')
                : 'Recente'
            };
          });
          setPosts(mapped);
        }
      } catch (err) {
        console.warn('Utilizando feed de destaque local da SFBJJ:', err);
      }
    }

    loadRemoteFeed();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <section id="instagram" className="py-24 px-4 max-w-7xl mx-auto scroll-mt-20 relative">
      {/* Background glow suave */}
      <div className="absolute top-[20%] left-[-5%] w-[320px] h-[320px] rounded-full bg-gold-500/5 blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[10%] right-[-5%] w-[320px] h-[320px] rounded-full bg-purple-500/5 blur-[140px] pointer-events-none" />

      <div className="space-y-12 relative z-10">
        {/* Cabeçalho da Seção com Card de Perfil */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-4 border-b border-obsidian-900">
          <div className="text-center md:text-left space-y-2">
            <div className="inline-flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-gold-450 border border-obsidian-800 px-3 py-1 bg-obsidian-950/60">
              <Sparkles className="w-3 h-3 text-gold-400" />
              Rotina & Destaques
            </div>
            <h2 className="text-2xl md:text-3xl font-black text-slate-100 uppercase tracking-wider flex items-center justify-center md:justify-start gap-3">
              <span>Siga a SFBJJ no Instagram</span>
            </h2>
            <p className="text-xs text-slate-400 max-w-xl">
              Fique por dentro das últimas notícias, fotos dos treinos, horários especiais e bastidores do dojo em Brasília.
            </p>
          </div>

          {/* Mini-Card Perfil Oficial */}
          <a
            href={SOCIAL_LINKS.INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3.5 bg-obsidian-900/80 hover:bg-obsidian-850 border border-obsidian-800 hover:border-gold-500/40 p-3.5 transition-all duration-300 group shadow-lg"
          >
            <div className="relative">
              <img
                src={profilePic}
                alt="Sagrada Família BJJ"
                className="w-12 h-12 rounded-full border border-gold-500/40 object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <span className="absolute -bottom-1 -right-1 bg-gradient-to-tr from-purple-600 to-pink-500 p-1 rounded-full text-white shadow-md">
                <InstagramIcon className="w-2.5 h-2.5" />
              </span>
            </div>
            <div className="flex flex-col text-left">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black uppercase tracking-wider text-slate-100 group-hover:text-gold-300 transition-colors">
                  {SOCIAL_LINKS.INSTAGRAM_HANDLE}
                </span>
                <ShieldCheck className="w-3.5 h-3.5 text-gold-400" />
              </div>
              <span className="text-[10px] text-slate-450 font-medium">
                {followers ? `${followers} seguidores • Brasília, DF` : 'Perfil Oficial • Brasília, DF'}
              </span>
              <span className="text-[9.5px] font-bold text-gold-450 flex items-center gap-1 mt-0.5">
                Acompanhar no Instagram <ExternalLink className="w-2.5 h-2.5" />
              </span>
            </div>
          </a>
        </div>

        {/* Grade de 4 Posts */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {posts.map((post) => (
            <a
              key={post.id}
              href={post.permalink}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative flex flex-col bg-obsidian-900 border border-obsidian-850 hover:border-gold-500/40 overflow-hidden transition-all duration-300 shadow-md hover:shadow-xl"
            >
              {/* Imagem do Post com Aspect Ratio 1:1 Quadrado */}
              <div className="relative aspect-square w-full overflow-hidden bg-obsidian-950">
                <img
                  src={post.mediaUrl}
                  alt={post.caption}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                />

                {/* Badge do tipo de mídia (Reels/Vídeo) */}
                {post.type === 'video' && (
                  <span className="absolute top-2.5 right-2.5 bg-black/65 backdrop-blur-md text-white p-1.5 rounded-full shadow-md">
                    <Play className="w-3.5 h-3.5 fill-current" />
                  </span>
                )}

                {/* Tag de categoria / data */}
                <span className="absolute top-2.5 left-2.5 text-[9px] font-black uppercase tracking-wider bg-obsidian-950/85 backdrop-blur-md text-gold-400 px-2 py-0.5 border border-gold-500/20">
                  {post.dateStr}
                </span>

                {/* Overlay no Hover com Métricas e Ação */}
                <div className="absolute inset-0 bg-obsidian-950/80 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center gap-3 p-4 text-center">
                  <div className="flex items-center gap-4 text-white text-xs font-bold">
                    <span className="flex items-center gap-1.5">
                      <Heart className="w-4 h-4 text-rose-500 fill-current" />
                      {post.likes}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MessageCircle className="w-4 h-4 text-slate-300 fill-current" />
                      {post.comments}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gold-450 border border-gold-500/30 px-3 py-1.5 bg-obsidian-900/60 flex items-center gap-1.5">
                    <InstagramIcon className="w-3 h-3" /> Ver Publicação
                  </span>
                </div>
              </div>

              {/* Legenda Resumida */}
              <div className="p-4 flex flex-col justify-between flex-1 bg-obsidian-900/50">
                <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed font-medium">
                  {post.caption}
                </p>
                <div className="mt-3 pt-3 border-t border-obsidian-850/60 flex items-center justify-between text-[10px] text-slate-500">
                  <span className="font-mono">{SOCIAL_LINKS.INSTAGRAM_HANDLE}</span>
                  <span className="text-gold-500/80 font-bold group-hover:text-gold-400 flex items-center gap-0.5">
                    Abrir <ExternalLink className="w-2.5 h-2.5 ml-0.5" />
                  </span>
                </div>
              </div>
            </a>
          ))}
        </div>

        {/* Botão de Rodapé da Seção */}
        <div className="text-center pt-4">
          <a
            href={SOCIAL_LINKS.INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2.5 px-6 py-3 bg-gradient-to-r from-purple-800/80 via-pink-700/80 to-amber-600/80 hover:from-purple-700 hover:via-pink-600 hover:to-amber-500 border border-pink-500/30 text-white font-black text-xs uppercase tracking-wider shadow-lg transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
          >
            <InstagramIcon className="w-4 h-4" />
            <span>Ver Todas as Publicações no @sfbjj_oficial</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-80" />
          </a>
        </div>
      </div>
    </section>
  );
};
export default InstagramFeed;
