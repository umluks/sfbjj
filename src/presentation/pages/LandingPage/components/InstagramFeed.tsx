import React, { useState, useEffect } from 'react';
import { ExternalLink, Heart, MessageCircle, Play, ShieldCheck, Sparkles } from 'lucide-react';
import { InstagramIcon } from '@/presentation/components/shared/icons/InstagramIcon';
import { SOCIAL_LINKS } from '@/constants/social';

import imgTeam from '@/assets/bjj_team_group.webp';
import imgSparring from '@/assets/bjj_adults_sparring.webp';
import imgKids from '@/assets/bjj_kids_class.webp';
import logoIcon from '@/assets/logo-d61-icon.png';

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

export const InstagramFeed: React.FC<InstagramFeedProps> = () => {
  const fallbackPosts: InstagramPost[] = [
    {
      id: 'post-1',
      type: 'image',
      mediaUrl: imgTeam,
      caption: 'Cerimônia de graduação e entrega de faixas na Distrito61 BJJ! Parabéns a todos os guerreiros pela constância no tatame. Oss! 🥋',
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
  const [profilePic, setProfilePic] = useState<string>(logoIcon);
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
      <div className="space-y-12 relative z-10">
        {/* Cabeçalho da Seção com Card de Perfil */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-4 border-b border-[#777777]/20">
          <div className="text-center md:text-left space-y-2">
            <div className="inline-flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-[#D4AF37] border border-[#777777]/30 rounded-full px-3 py-1 bg-[#181818]">
              <Sparkles className="w-3 h-3 text-[#D4AF37]" />
              Rotina & Destaques
            </div>
            <h2 className="text-2xl md:text-3xl font-black text-[#F5F5F5] uppercase tracking-wider flex items-center justify-center md:justify-start gap-3">
              <span>Siga a Distrito61 BJJ no Instagram</span>
            </h2>
            <p className="text-xs text-[#B8B8B8] max-w-xl">
              Fique por dentro das últimas notícias, fotos dos treinos, horários especiais e bastidores do tatame em Brasília.
            </p>
          </div>

          {/* Mini-Card Perfil Oficial */}
          <a
            href={SOCIAL_LINKS.INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3.5 bg-[#181818] hover:bg-[#222222] border border-[#777777]/25 hover:border-[#D4AF37]/50 rounded-xl p-3.5 transition-all duration-200 group focus-ring"
          >
            <div className="relative">
              <img
                src={profilePic}
                alt="Distrito61 BJJ — Brazilian Jiu-Jitsu"
                decoding="async"
                className="w-12 h-12 rounded-xl border border-[#D4AF37]/35 object-cover bg-[#111111] p-1 group-hover:scale-105 transition-transform duration-200"
              />
              <span className="absolute -bottom-1 -right-1 bg-[#D4AF37] p-1 rounded-full text-[#111111] shadow-sm">
                <InstagramIcon className="w-2.5 h-2.5" />
              </span>
            </div>
            <div className="flex flex-col text-left">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black uppercase tracking-wider text-[#F5F5F5] group-hover:text-[#D4AF37] transition-colors">
                  {SOCIAL_LINKS.INSTAGRAM_HANDLE}
                </span>
                <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37]" />
              </div>
              <span className="text-[10px] text-[#777777] font-medium">
                {followers ? `${followers} seguidores • Brasília, DF` : 'Perfil Oficial • Brasília, DF'}
              </span>
              <span className="text-[9.5px] font-bold text-[#D4AF37] flex items-center gap-1 mt-0.5">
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
              className="group relative flex flex-col bg-[#181818] border border-[#777777]/20 hover:border-[#D4AF37]/45 rounded-xl overflow-hidden transition-all duration-300 shadow-md hover:shadow-xl"
            >
              {/* Imagem do Post com Aspect Ratio 1:1 Quadrado */}
              <div className="relative aspect-square w-full overflow-hidden bg-[#111111]">
                <img
                  src={post.mediaUrl}
                  alt={post.caption}
                  decoding="async"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                />

                {/* Badge do tipo de mídia (Reels/Vídeo) */}
                {post.type === 'video' && (
                  <span className="absolute top-2.5 right-2.5 bg-black/70 backdrop-blur-md text-[#F5F5F5] p-1.5 rounded-full shadow-md border border-[#777777]/30">
                    <Play className="w-3.5 h-3.5 fill-current" />
                  </span>
                )}

                {/* Tag de categoria / data */}
                <span className="absolute top-2.5 left-2.5 text-[9px] font-black uppercase tracking-wider bg-[#111111]/85 backdrop-blur-md text-[#D4AF37] px-2.5 py-0.5 rounded-full border border-[#D4AF37]/25">
                  {post.dateStr}
                </span>

                {/* Overlay no Hover com Métricas e Ação */}
                <div className="absolute inset-0 bg-[#111111]/80 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center gap-3 p-4 text-center">
                  <div className="flex items-center gap-4 text-[#F5F5F5] text-xs font-bold">
                    <span className="flex items-center gap-1.5">
                      <Heart className="w-4 h-4 text-rose-500 fill-current" />
                      {post.likes}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MessageCircle className="w-4 h-4 text-[#B8B8B8] fill-current" />
                      {post.comments}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#D4AF37] border border-[#D4AF37]/35 rounded-lg px-3 py-1.5 bg-[#181818]/80 flex items-center gap-1.5">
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
            className="btn-gold inline-flex items-center gap-2.5 px-6 py-3 font-black text-xs uppercase tracking-wider shadow-lg transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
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
