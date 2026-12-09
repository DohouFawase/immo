import Link from "next/link";
import {
  ArrowRight,
  BedDouble,
  Building2,
  Heart,
  MapPin,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";

const previews = [
  {
    title: "Villa contemporaine",
    place: "Cotonou · Haie Vive",
    price: "185 000 000 FCFA",
    image:
      "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=900&q=85",
    beds: "4 chambres",
  },
  {
    title: "Appartement lumineux",
    place: "Cotonou · Fidjrossè",
    price: "450 000 FCFA / mois",
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=85",
    beds: "2 chambres",
  },
];

export default function HomeMockupSection() {
  return (
    <section className="overflow-hidden bg-white py-16 sm:py-20 lg:py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-[.8fr_1.2fr] lg:gap-16 lg:px-10">
        <div className="max-w-xl">
          <p className="text-[11px] font-bold uppercase tracking-[.2em] text-[#a17b35]">
            Une recherche plus claire
          </p>
          <h2 className="mt-3 font-[family-name:var(--font-plus-jakarta-sans)] text-3xl font-bold tracking-tight text-[#193b34] sm:text-4xl">
            Tout votre projet immobilier, au même endroit.
          </h2>
          <p className="mt-4 text-sm leading-7 text-[#77857c] sm:text-base">
            Parcourez les annonces, comparez les informations essentielles et
            contactez un professionnel depuis une interface simple, pensée pour
            votre recherche au Bénin.
          </p>
          <ul className="mt-7 space-y-4 text-sm font-semibold text-[#36584d]">
            <li className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-[#edf3ec] text-[#28675b]"><SlidersHorizontal size={17}/></span>Des critères adaptés à chaque type de bien</li>
            <li className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-[#edf3ec] text-[#28675b]"><ShieldCheck size={17}/></span>Les détails utiles pour comparer les annonces</li>
            <li className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-[#edf3ec] text-[#28675b]"><Building2 size={17}/></span>Maisons, locations, chambres et parcelles</li>
          </ul>
          <Link href="/#recherche" className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#153a34] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1d4b42]">
            Lancer ma recherche <ArrowRight size={16} className="text-[#f4c66a]"/>
          </Link>
        </div>

        <div className="relative mx-auto w-full max-w-2xl rounded-[28px] border border-[#e3e9e1] bg-[#f6f8f4] p-3 shadow-[0_35px_90px_-45px_rgba(21,58,52,.45)] sm:p-5">
          <div className="absolute -right-7 -top-7 size-28 rounded-full bg-[#f4c66a]/20 blur-2xl" aria-hidden="true"/>
          <div className="relative overflow-hidden rounded-[21px] border border-[#e8ece6] bg-white">
            <div className="flex items-center justify-between border-b border-[#edf0eb] px-4 py-3 sm:px-5">
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 place-items-center rounded-xl bg-[#153a34] text-[#f4c66a]"><Building2 size={16}/></span>
                <span className="text-sm font-extrabold tracking-tight text-[#193b34]">ImmoGest</span>
              </div>
              <span className="rounded-full bg-[#edf3ec] px-3 py-1.5 text-[10px] font-bold text-[#28675b]">Explorer les biens</span>
            </div>
            <div className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#a17b35]">Votre sélection</p>
                  <h3 className="mt-1 text-lg font-bold text-[#193b34]">Biens à découvrir</h3>
                </div>
                <span className="grid size-9 place-items-center rounded-full border border-[#e7ebe5] text-[#64736a]"><Search size={16}/></span>
              </div>
              <div className="mt-4 flex gap-2 overflow-hidden">
                {["Tous", "Maisons", "Appartements", "Chambres"].map((filter, index) => (
                  <span key={filter} className={`shrink-0 rounded-full px-3 py-2 text-[10px] font-bold ${index === 0 ? "bg-[#153a34] text-white" : "bg-[#f3f6f2] text-[#64736a]"}`}>{filter}</span>
                ))}
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {previews.map((property) => (
                  <article key={property.title} className="overflow-hidden rounded-2xl border border-[#e8ece6] bg-white">
                    <div className="relative h-32 bg-cover bg-center sm:h-36" style={{ backgroundImage: `url('${property.image}')` }}>
                      <span className="absolute right-2.5 top-2.5 grid size-8 place-items-center rounded-full bg-white/95 text-[#547064]"><Heart size={15}/></span>
                      <span className="absolute bottom-2.5 left-2.5 rounded-full bg-[#153a34]/90 px-2.5 py-1 text-[9px] font-bold text-white">À vendre</span>
                    </div>
                    <div className="p-3.5">
                      <p className="flex items-center gap-1 text-[10px] text-[#849087]"><MapPin size={12}/>{property.place}</p>
                      <h4 className="mt-1.5 text-sm font-bold text-[#193b34]">{property.title}</h4>
                      <p className="mt-2 text-xs font-extrabold text-[#28675b]">{property.price}</p>
                      <p className="mt-2 flex items-center gap-1.5 border-t border-[#edf0eb] pt-2.5 text-[10px] font-semibold text-[#64736a]"><BedDouble size={13} className="text-[#a17b35]"/>{property.beds}</p>
                    </div>
                  </article>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between rounded-xl bg-[#f5f7f3] px-3.5 py-3 text-[10px] text-[#64736a]">
                <span className="flex items-center gap-2 font-semibold"><SlidersHorizontal size={14}/>Affinez votre recherche</span>
                <span className="font-bold text-[#28675b]">Filtres <ArrowRight size={12} className="ml-1 inline"/></span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
