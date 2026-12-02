"use client";

import { useState } from "react";

const content = {
  fr: {
    eyebrow: "Pour les professionnels de l’immobilier",
    title: "Simplifiez la gestion de vos ventes",
    description: "ImmoGest rassemble les outils pour suivre vos vendeurs, vos transactions et les documents de vos clients.",
    problem: "Problème rencontré",
    solution: "Solution proposée",
    rows: [
      ["Gestion manuelle des demandes de vente", "CRM immobilier personnalisé"],
      ["Difficulté à suivre les vendeurs", "Tableau de bord de gestion des prospects"],
      ["Processus de vente complexe", "Workflow automatisé des transactions"],
      ["Manque de transparence pour les clients", "Espace client sécurisé"],
      ["Collecte de documents dispersée", "Portail documentaire sécurisé"],
      ["Qualification manuelle des vendeurs", "Système intelligent de qualification des prospects"],
    ],
  },
  en: {
    eyebrow: "For real estate professionals",
    title: "Simplify your property sales",
    description: "ImmoGest brings together the tools to manage sellers, track transactions, and organize client documents.",
    problem: "Challenge",
    solution: "Proposed solution",
    rows: [
      ["Manually handling sales inquiries", "Custom real estate CRM"],
      ["Difficulty tracking sellers", "Prospect management dashboard"],
      ["Complex sales process", "Automated transaction workflow"],
      ["Limited transparency for clients", "Secure client portal"],
      ["Documents scattered across channels", "Secure document portal"],
      ["Manual seller qualification", "Intelligent prospect qualification system"],
    ],
  },
} as const;

export default function SellerSolutionsSection() {
  const [language, setLanguage] = useState<"fr" | "en">("fr");
  const copy = content[language];

  return (
    <section id="solutions-vendeurs" lang={language} className="bg-[#f5f7f3] py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[.2em] text-[#a17b35]">{copy.eyebrow}</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#193b34] sm:text-4xl">{copy.title}</h2>
            <p className="mt-3 text-sm leading-6 text-[#77857c]">{copy.description}</p>
          </div>
          <div className="inline-flex w-fit rounded-full border border-[#dfe7dd] bg-white p-1" aria-label="Choose language">
            {(["fr", "en"] as const).map((option) => (
              <button
                key={option}
                type="button"
                lang={option}
                aria-pressed={language === option}
                onClick={() => setLanguage(option)}
                className={`rounded-full px-4 py-2 text-xs font-bold transition ${language === option ? "bg-[#153a34] text-white" : "text-[#52685d] hover:bg-[#f1f5ef]"}`}
              >
                {option === "fr" ? "FR" : "EN"}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-8 overflow-hidden rounded-[22px] border border-[#e5eae3] bg-white">
          <div className="hidden grid-cols-2 gap-4 bg-[#153a34] px-6 py-4 text-xs font-bold uppercase tracking-[.12em] text-white sm:grid">
            <span>{copy.problem}</span><span>{copy.solution}</span>
          </div>
          <div className="divide-y divide-[#edf0eb]">
            {copy.rows.map(([problem, solution]) => (
              <article key={problem} className="grid gap-2 px-5 py-4 sm:grid-cols-2 sm:gap-4 sm:px-6">
                <h3 className="text-sm font-semibold leading-6 text-[#52685d]">{problem}</h3>
                <p className="text-sm font-bold leading-6 text-[#193b34] sm:before:content-none before:mr-2 before:font-semibold before:text-[#a17b35] before:content-['Solution_·']">{solution}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
