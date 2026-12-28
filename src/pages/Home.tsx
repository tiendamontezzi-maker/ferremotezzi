import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, ArrowRight, ArrowLeft, Volume2, VolumeX, Sparkles, ShieldCheck, Zap } from 'lucide-react';
import { ProductCard } from '../components/catalog/ProductCard';
import { useProducts } from '../context/ProductContext';

export const Home: React.FC = () => {
  const { products } = useProducts();
  const [testimonialPage, setTestimonialPage] = useState(0);
  const [isVideoMuted, setIsVideoMuted] = useState(true);
  const heroVideoRef = useRef<HTMLVideoElement | null>(null);
  const sliderRef = useRef<HTMLDivElement | null>(null);

  // Featured products for the bottom interactive slider
  const sliderProducts = (products.filter(p => p.is_featured).length >= 6
    ? products.filter(p => p.is_featured)
    : products
  ).slice(0, 10);

  const scrollSlider = (direction: 'left' | 'right') => {
    if (!sliderRef.current) return;
    const container = sliderRef.current;
    const step = Math.max(280, Math.floor(container.clientWidth * 0.75));
    container.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth'
    });
  };

  // Exactly 12 items for the 3x4 grid seen in the user reference image
  const recentProducts = products.slice(0, 12);

  // Testimonials as shown in the reference image
  const testimonials = [
    {
      id: 1,
      text: "La precisión milimétrica de las correderas y bisagras invisibles de Montezzi transformó la entrega de nuestro penthouse en El Poblado.",
      author: "Arq. Valentina Restrepo",
      city: "Medellín"
    },
    {
      id: 2,
      text: "El cajón de seguridad con watch winder es el detalle que todos nuestros clientes de vestidores de lujo piden de forma indispensable.",
      author: "Mateo Morales (Mobel Design)",
      city: "Bogotá"
    },
    {
      id: 3,
      text: "Excelente relación entre ingeniería silenciosa y acabados en nogal y grafito. Tiempos de entrega impecables para fabricantes.",
      author: "Estudio Londoño Arquitectos",
      city: "Cali"
    },
    {
      id: 4,
      text: "La canasta elevable eléctrica superó todas las expectativas técnicas de la cocina integral. Servicio posventa de primer nivel.",
      author: "Daniel Echeverri (Carpintería Fina)",
      city: "Pereira"
    }
  ];

  return (
    <div className="bg-white text-obsidian space-y-20 sm:space-y-28">
      {/* 0. VIDEO HEADER GLASSFORMISTA (10 segundos exactos · Enfoque en Cocina Inteligente Motorizada) */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#FBF9F5] via-[#FFFFFF] to-[#F2ECE2] border-b border-black/[0.06]">
        {/* Ambient Glassmorphism Refraction Orbs */}
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#C89D54]/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 right-10 w-[28rem] h-[28rem] rounded-full bg-[#5A3927]/10 blur-3xl pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[36rem] h-[36rem] rounded-full bg-white/60 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-10 sm:py-14 lg:py-16 grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-12">
          {/* Left Column: Luxury Glassmorphic Card */}
          <div className="lg:col-span-5">
            <div className="bg-white/65 backdrop-blur-2xl border border-white/90 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.08)] rounded-3xl p-6 sm:p-8 lg:p-9 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/85 backdrop-blur-md border border-[#C89D54]/30 shadow-2xs">
                <span className="w-1.5 h-1.5 rounded-full bg-[#B68A48] animate-pulse" />
                <span className="text-[10px] uppercase tracking-[0.22em] text-[#5A3927] font-mono font-semibold">
                  Cocina Inteligente · Colección 2026
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-sans font-bold text-obsidian uppercase tracking-[0.1em] leading-[1.14]">
                Detalles que definen lujo
              </h1>

              <p className="text-xs sm:text-sm text-obsidian/75 font-sans leading-relaxed">
                Descubre la funcionalidad de nuestros sistemas elevables motorizados, loceros eléctricos y organizadores de alta gama diseñados para transformar cocinas contemporáneas y clósets de autor.
              </p>

              {/* Glassmorphic Feature Pills */}
              <div className="grid grid-cols-3 gap-2.5 pt-1">
                <div className="bg-white/75 backdrop-blur-md border border-black/[0.06] rounded-2xl p-2.5 text-center space-y-1 shadow-2xs">
                  <Zap className="w-3.5 h-3.5 text-[#B68A48] mx-auto" />
                  <span className="block text-[10px] font-semibold text-obsidian leading-tight">
                    Elevación Eléctrica
                  </span>
                </div>
                <div className="bg-white/75 backdrop-blur-md border border-black/[0.06] rounded-2xl p-2.5 text-center space-y-1 shadow-2xs">
                  <Sparkles className="w-3.5 h-3.5 text-[#B68A48] mx-auto" />
                  <span className="block text-[10px] font-semibold text-obsidian leading-tight">
                    Luz LED Integrada
                  </span>
                </div>
                <div className="bg-white/75 backdrop-blur-md border border-black/[0.06] rounded-2xl p-2.5 text-center space-y-1 shadow-2xs">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#B68A48] mx-auto" />
                  <span className="block text-[10px] font-semibold text-obsidian leading-tight">
                    Garantía 2 Meses
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/catalogo"
                  className="inline-flex items-center gap-2 text-xs font-sans font-bold uppercase tracking-[0.2em] text-white bg-black hover:bg-black/85 px-6 py-3.5 rounded-full transition-all shadow-md group"
                >
                  <span>Explorar Catálogo</span>
                  <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Link>
                <Link
                  to="/distribucion"
                  className="inline-flex items-center gap-2 text-xs font-sans font-semibold uppercase tracking-[0.16em] text-obsidian bg-white/80 hover:bg-white border border-black/15 px-5 py-3.5 rounded-full backdrop-blur-md transition-all shadow-2xs"
                >
                  <span>Aliados & Arquitectos</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Right Column: Glassmorphic Double-Bezel Video Frame Focused on Smart Kitchen */}
          <div className="lg:col-span-7">
            <div className="p-2.5 sm:p-3.5 rounded-[28px] bg-white/60 backdrop-blur-2xl border border-white/95 shadow-[0_24px_60px_-14px_rgba(0,0,0,0.14)]">
              <div className="relative w-full h-[430px] sm:h-[520px] lg:h-[570px] rounded-[20px] overflow-hidden bg-[#18181B]">
                <video
                  ref={heroVideoRef}
                  src="/videos/hero-montezzi.mp4"
                  autoPlay
                  muted={isVideoMuted}
                  loop
                  playsInline
                  preload="auto"
                  onTimeUpdate={(e) => {
                    if (e.currentTarget.currentTime >= 10) {
                      e.currentTarget.currentTime = 0;
                    }
                  }}
                  className="w-full h-full object-cover object-[90%_42%] scale-[1.22] origin-right"
                />

                {/* Subtle bottom gradient for glass pill legibility */}
                <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/55 to-transparent pointer-events-none" />

                <div className="absolute bottom-4 left-4 z-10 px-3.5 py-1.5 rounded-full bg-white/20 backdrop-blur-xl border border-white/35 text-[10px] font-mono uppercase tracking-wider text-white shadow-sm">
                  Sistemas Elevables & Organización Motorizada
                </div>

                {/* Glassmorphic Sound Toggle Button */}
                <button
                  type="button"
                  onClick={() => {
                    const nextMuted = !isVideoMuted;
                    setIsVideoMuted(nextMuted);
                    if (heroVideoRef.current) {
                      heroVideoRef.current.muted = nextMuted;
                    }
                  }}
                  aria-label={isVideoMuted ? 'Activar sonido del video' : 'Silenciar video'}
                  title={isVideoMuted ? 'Activar sonido' : 'Silenciar'}
                  className="absolute bottom-4 right-4 z-20 w-10 h-10 rounded-full bg-white/20 hover:bg-white/35 text-white border border-white/35 backdrop-blur-xl flex items-center justify-center transition-all cursor-pointer shadow-sm"
                >
                  {isVideoMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. RECENT PRODUCTS (Fiel a la foto: título centrado "Recent Products", retícula 4 columnas con fondos cuadrados suaves y estrellas doradas) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-sans font-bold text-obsidian tracking-widest uppercase">
            Recent Products
          </h2>
          <p className="text-xs text-obsidian/50 font-sans tracking-widest uppercase">
            Colección Oficial Montezzi 2026
          </p>
        </div>

        {/* 4-Column Product Grid (Exact 3 rows x 4 cols = 12 products like in screenshot) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
          {recentProducts.map((product, idx) => (
            <ProductCard key={product.id} product={product} showStars={true} priority={idx < 4} />
          ))}
        </div>

        {/* Minimalist Centered Load More button in pure black */}
        <div className="pt-8 text-center">
          <Link
            to="/catalogo"
            className="inline-flex items-center gap-3 text-xs font-sans tracking-[0.22em] uppercase font-bold text-white bg-black hover:bg-black/85 px-8 py-3.5 rounded-xs transition-all shadow-md"
          >
            <span>‹</span>
            <span>Explorar Catálogo Completo</span>
            <span>›</span>
          </Link>
        </div>
      </section>

      {/* 2.5. ARCHITECTURAL CRAFTSMANSHIP & NOBLE WOOD SYNERGY STRIP */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="wood-card rounded-2xl p-8 sm:p-12 relative overflow-hidden border border-[#5A3927]/20 shadow-lg">
          {/* Subtle warm wood grain accent line at top */}
          <div className="absolute top-0 left-0 right-0 h-1 wood-ribbon" />
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-3">
              <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#5A3927] font-medium">
                Ebanistería de Vanguardia
              </span>
              <h3 className="font-sans text-xl sm:text-2xl font-bold uppercase tracking-wider text-obsidian leading-snug">
                Maderas Nobles & Mecanismos Invisibles
              </h3>
              <p className="font-serif italic text-xs sm:text-sm text-obsidian/70 leading-relaxed">
                Nuestros herrajes han sido concebidos para convivir en equilibrio milimétrico con nogal americano, roble europeo, cedro y tableros enchapados de alta gama.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-sans">
              <div className="p-4 bg-white/80 backdrop-blur-sm rounded-xl border border-[#5A3927]/15 space-y-1.5 shadow-2xs">
                <span className="text-[#5A3927] font-mono font-medium text-xs block">01 · VETA PURA</span>
                <h4 className="font-sans font-bold uppercase tracking-wider text-obsidian text-[11px]">Respeto al Material</h4>
                <p className="text-[11px] text-obsidian/65 font-sans leading-normal">
                  Sistemas embutidos que preservan la continuidad y belleza orgánica del mueble.
                </p>
              </div>

              <div className="p-4 bg-white/80 backdrop-blur-sm rounded-xl border border-[#5A3927]/15 space-y-1.5 shadow-2xs">
                <span className="text-[#5A3927] font-mono font-medium text-xs block">02 · TOLERANCIA</span>
                <h4 className="font-sans font-bold uppercase tracking-wider text-obsidian text-[11px]">Ajuste Tridimensional</h4>
                <p className="text-[11px] text-obsidian/65 font-sans leading-normal">
                  Regulación precisa en 3 ejes para calibrar holguras perfectas entre frentes de madera.
                </p>
              </div>

              <div className="p-4 bg-white/80 backdrop-blur-sm rounded-xl border border-[#5A3927]/15 space-y-1.5 shadow-2xs">
                <span className="text-[#5A3927] font-mono font-medium text-xs block">03 · SILENCIO</span>
                <h4 className="font-sans font-bold uppercase tracking-wider text-obsidian text-[11px]">Amortiguación Suave</h4>
                <p className="text-[11px] text-obsidian/65 font-sans leading-normal">
                  Pistones hidráulicos de alta durabilidad certificados para más de 50.000 ciclos.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. TESTIMONIAL (Fiel a la foto: título "Testimonial", 4 tarjetas numeradas con badge circular, cita y autor) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 pt-4">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-sans font-bold text-obsidian tracking-widest uppercase">
            Testimonial
          </h2>
          <p className="text-xs text-obsidian/50 font-sans tracking-widest uppercase">
            La confianza de quienes especifican y construyen
          </p>
        </div>

        <div className="relative">
          {/* Testimonial Cards Row with Glassmorphism */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {testimonials.map(item => (
              <div
                key={item.id}
                className="flex flex-col items-center text-center p-7 glass-card space-y-4 rounded-xl border border-white/80"
              >
                {/* Number Badge Circle in Sleek Black with Frosted Border */}
                <div className="w-8 h-8 rounded-full bg-black text-white font-mono text-xs font-bold flex items-center justify-center shadow-md border border-white/20">
                  {item.id}
                </div>

                {/* Quote */}
                <p className="text-xs text-obsidian/75 font-sans leading-relaxed italic">
                  "{item.text}"
                </p>

                {/* Author & City */}
                <div className="pt-2">
                  <h4 className="text-xs font-sans font-bold text-obsidian uppercase tracking-wide">
                    {item.author}
                  </h4>
                  <span className="text-[10px] font-sans text-obsidian/50 uppercase tracking-wider">
                    {item.city}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. SLIDER DE PRODUCTOS DESTACADOS MONTEZZI */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-12">
        <div className="bg-white/70 backdrop-blur-2xl rounded-3xl p-6 sm:p-10 border border-[#EAE7E1] shadow-[0_20px_50px_-14px_rgba(0,0,0,0.06)] space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-block text-[10px] font-mono uppercase tracking-[0.22em] text-[#B68A48] font-bold">
                Catálogo Real Montezzi
              </span>
              <h2 className="font-sans text-xl sm:text-2xl text-obsidian font-bold uppercase tracking-wider">
                Explora Nuestros Herrajes
              </h2>
              <p className="text-xs text-obsidian/60 font-sans">
                Desliza para ver las referencias disponibles con envío a toda Colombia.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => scrollSlider('left')}
                aria-label="Productos anteriores"
                className="w-10 h-10 rounded-full bg-white border border-black/15 hover:bg-black hover:text-white text-obsidian flex items-center justify-center transition-all shadow-2xs cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollSlider('right')}
                aria-label="Siguientes productos"
                className="w-10 h-10 rounded-full bg-white border border-black/15 hover:bg-black hover:text-white text-obsidian flex items-center justify-center transition-all shadow-2xs cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            ref={sliderRef}
            className="flex gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {sliderProducts.map((product) => (
              <div
                key={product.id}
                className="min-w-[240px] sm:min-w-[260px] lg:min-w-[280px] snap-start shrink-0"
              >
                <ProductCard product={product} showStars={true} />
              </div>
            ))}
          </div>
        </div>
      </section>

    </div>
  );
};
