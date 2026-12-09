/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useRef, useState } from "react";
import { readCurrentUser } from "@/data/currentUser";
import { apiFetch } from "@/lib/apiFetch";

const API = (
  process.env.NEXT_PUBLIC_LAND_API_URL || "http://localhost:8000/api"
).replace(/\/$/, "");
type Contract = {
  id: string;
  tenant_name: string;
  property?: { title: string };
};
type Item = {
  id?: string;
  room: string;
  element: string;
  condition: string;
  notes: string | null;
  photo_urls?: string[];
};
type Inventory = {
  id: string;
  stage: string;
  general_notes: string | null;
  items: Item[];
  signatures: { signer_role: string; signer_name: string; signed_at: string }[];
  completed_at?: string;
};
const blank = (): Item => ({
  room: "",
  element: "",
  condition: "good",
  notes: "",
});

export default function InventoryPage() {
  const [user, setUser] = useState(readCurrentUser());
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [contractId, setContractId] = useState("");
  const [stage, setStage] = useState("entry");
  const [items, setItems] = useState<Item[]>([blank()]);
  const [files, setFiles] = useState<File[][]>([[]]);
  const [inventories, setInventories] = useState<Inventory[]>([]);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const hasInk = useRef(false);
  const reload = async (id: string) => {
    const response = await apiFetch(
      `${API}/rental-contracts/${id}/inventories`,
    );
    const body = await response.json();
    if (!response.ok)
      throw new Error(
        body.message || "Chargement des états des lieux impossible.",
      );
    setInventories(body.data);
  };
  useEffect(() => {
    if (!user?.email) {
      setError("Connectez-vous pour consulter vos états des lieux.");
      return;
    }
    void apiFetch(`${API}/rental-contracts`)
      .then(async (r) => {
        const b = await r.json();
        if (!r.ok) throw new Error(b.message);
        setContracts(b.data);
        if (b.data[0]) setContractId(b.data[0].id);
      })
      .catch((e: unknown) =>
        setError(e instanceof Error ? e.message : "Erreur de chargement."),
      );
  }, [user]);
  useEffect(() => {
    if (contractId && user?.email)
      void reload(contractId).catch((e: unknown) =>
        setError(e instanceof Error ? e.message : "Erreur de chargement."),
      );
  }, [contractId, user]);
  useEffect(() => {
    const existing = inventories.find((entry) => entry.stage === stage);
    if (!existing) {
      setItems([blank()]);
      setFiles([[]]);
      setNotes("");
      return;
    }
    setItems(
      existing.items.map((item) => ({
        id: item.id,
        room: item.room,
        element: item.element,
        condition: item.condition,
        notes: item.notes,
      })),
    );
    setFiles(existing.items.map(() => []));
    setNotes(existing.general_notes || "");
  }, [inventories, stage]);
  const updateItem = (index: number, value: Partial<Item>) =>
    setItems((rows) =>
      rows.map((row, i) => (i === index ? { ...row, ...value } : row)),
    );
  const save = async () => {
    if (!user?.email || !contractId) return;
    setBusy(true);
    setError("");
    const form = new FormData();
    form.set("stage", stage);
    form.set("general_notes", notes);
    form.set("items", "");
    items.forEach((item, i) => {
      if (item.id) form.set(`items[${i}][id]`, item.id);
      form.set(`items[${i}][room]`, item.room);
      form.set(`items[${i}][element]`, item.element);
      form.set(`items[${i}][condition]`, item.condition);
      form.set(`items[${i}][notes]`, item.notes || "");
      files[i]?.forEach((file) => form.append(`items[${i}][photos][]`, file));
    });
    try {
      const response = await apiFetch(
        `${API}/rental-contracts/${contractId}/inventories`,
        { method: "PUT", body: form },
      );
      const body = await response.json();
      if (!response.ok)
        throw new Error(
          body.message ||
            (Object.values(body.errors ?? {}).flat()[0] as string) ||
            "Enregistrement impossible.",
        );
      await reload(contractId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur d’enregistrement.");
    } finally {
      setBusy(false);
    }
  };
  const sign = async () => {
    if (!user?.email || !contractId) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const inventory = inventories.find((entry) => entry.stage === stage);
    if (!inventory) {
      setError("Enregistrez d’abord les éléments de l’état des lieux.");
      return;
    }
    if (!hasInk.current) {
      setError("Dessinez votre signature avant de confirmer.");
      return;
    }
    setBusy(true);
    try {
      const response = await apiFetch(
        `${API}/rental-contracts/${contractId}/inventories/${inventory.id}/sign`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ signature: canvas.toDataURL("image/png") }),
        },
      );
      const body = await response.json();
      if (!response.ok)
        throw new Error(body.message || "Signature impossible.");
      await reload(contractId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Signature impossible.");
    } finally {
      setBusy(false);
    }
  };
  const downloadPdf = async () => {
    if (!user?.email || !contractId || !inventory) return;
    setBusy(true);
    setError("");
    try {
      const response = await apiFetch(
        `${API}/rental-contracts/${contractId}/inventories/${inventory.id}/pdf`,
      );
      if (!response.ok) {
        const body = await response.json();
        throw new Error(body.message || "Téléchargement du PDF impossible.");
      }
      const url = URL.createObjectURL(await response.blob());
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `etat-des-lieux-${inventory.stage}.pdf`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Téléchargement impossible.");
    } finally {
      setBusy(false);
    }
  };
  const start = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawing.current = true;
    canvas.setPointerCapture(event.pointerId);
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.beginPath();
    ctx.moveTo(
      ((event.clientX - rect.left) * canvas.width) / rect.width,
      ((event.clientY - rect.top) * canvas.height) / rect.height,
    );
  };
  const move = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#153a34";
    ctx.lineTo(
      ((event.clientX - rect.left) * canvas.width) / rect.width,
      ((event.clientY - rect.top) * canvas.height) / rect.height,
    );
    ctx.stroke();
    hasInk.current = true;
  };
  const inventory = inventories.find((entry) => entry.stage === stage);
  const signed =
    inventory?.signatures.some(
      (signature) => signature.signer_role === user?.role,
    ) ?? false;
  const canCreate = user?.role === "tenant";
  return (
    <article className=" space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-widest text-[#a17b35]">
          Bail numérique
        </p>
        <h1 className="mt-2 text-3xl font-bold text-[#153a34]">
          États des lieux
        </h1>
        <p className="mt-2 text-sm text-[#718077]">
          Décrivez chaque pièce, joignez des photos et faites signer les
          parties.
        </p>
      </header>
      {error && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 p-3 text-sm text-red-800"
        >
          {error}
        </p>
      )}
      <section className="grid gap-3 rounded-2xl border bg-white p-5 sm:grid-cols-2">
        <label className="text-xs font-semibold">
          Bail
          <select
            value={contractId}
            onChange={(e) => setContractId(e.target.value)}
            className="mt-1 w-full rounded-lg border p-3"
          >
            {contracts.map((contract) => (
              <option value={contract.id} key={contract.id}>
                {contract.property?.title || "Logement"} ·{" "}
                {contract.tenant_name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-semibold">
          Étape
          <select
            value={stage}
            onChange={(e) => setStage(e.target.value)}
            className="mt-1 w-full rounded-lg border p-3"
          >
            <option value="entry">Entrée</option>
            <option value="exit">Sortie</option>
          </select>
        </label>
      </section>
      {canCreate && (
        <>
          <section className="space-y-3">
            {items.map((item, index) => (
              <div
                key={index}
                className="grid gap-3 rounded-2xl border bg-white p-4 sm:grid-cols-2"
              >
                <label className="text-xs font-semibold">
                  Pièce
                  <input
                    value={item.room}
                    onChange={(e) =>
                      updateItem(index, { room: e.target.value })
                    }
                    placeholder="Chambre"
                    className="mt-1 w-full rounded-lg border p-3"
                  />
                </label>
                <label className="text-xs font-semibold">
                  Élément
                  <input
                    value={item.element}
                    onChange={(e) =>
                      updateItem(index, { element: e.target.value })
                    }
                    placeholder="Mur, fenêtre…"
                    className="mt-1 w-full rounded-lg border p-3"
                  />
                </label>
                <label className="text-xs font-semibold">
                  État
                  <select
                    value={item.condition}
                    onChange={(e) =>
                      updateItem(index, { condition: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border p-3"
                  >
                    <option value="good">Bon</option>
                    <option value="fair">Usure normale</option>
                    <option value="damaged">Endommagé</option>
                    <option value="missing">Manquant</option>
                  </select>
                </label>
                <label className="text-xs font-semibold">
                  Photos
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) =>
                      setFiles((all) =>
                        all.map((f, i) =>
                          i === index ? Array.from(e.target.files || []) : f,
                        ),
                      )
                    }
                    className="mt-1 block w-full rounded-lg border p-2"
                  />
                </label>
                <label className="text-xs font-semibold sm:col-span-2">
                  Observations
                  <textarea
                    value={item.notes || ""}
                    onChange={(e) =>
                      updateItem(index, { notes: e.target.value })
                    }
                    rows={2}
                    className="mt-1 w-full rounded-lg border p-3"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setItems((rows) => rows.filter((_, i) => i !== index));
                    setFiles((rows) => rows.filter((_, i) => i !== index));
                  }}
                  className="text-left text-xs font-semibold text-red-700 sm:col-span-2"
                >
                  Retirer cet élément
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => {
                setItems((rows) => [...rows, blank()]);
                setFiles((rows) => [...rows, []]);
              }}
              className="rounded-xl border bg-white px-4 py-3 text-sm font-semibold text-[#153a34]"
            >
              + Ajouter un élément
            </button>
          </section>
          <label className="block rounded-2xl border bg-white p-5 text-xs font-semibold">
            Notes générales
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="mt-2 w-full rounded-lg border p-3"
            />
          </label>
          <button
            disabled={
              busy ||
              !contractId ||
              !items.length ||
              Boolean(inventory?.signatures.length)
            }
            onClick={() => void save()}
            className="rounded-xl bg-[#153a34] px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
          >
            {inventory?.signatures.length
              ? "État des lieux verrouillé après signature"
              : "Enregistrer l’état des lieux"}
          </button>
        </>
      )}
      {!canCreate && !inventory && (
        <p className="rounded-2xl border bg-white p-5 text-sm text-[#718077]">
          Le locataire n’a pas encore ajouté d’état des lieux pour cette étape.
        </p>
      )}
      {inventory && (
        <section className="rounded-2xl border bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold text-[#153a34]">
              Signatures · {stage === "entry" ? "Entrée" : "Sortie"}
            </h2>
            {inventory.completed_at && (
              <button
                disabled={busy}
                onClick={() => void downloadPdf()}
                className="rounded-lg border border-[#153a34] px-4 py-2 text-sm font-semibold text-[#153a34] disabled:opacity-50"
              >
                Télécharger le PDF signé
              </button>
            )}
          </div>
          <div className="mt-3 space-y-2">
            {inventory.items.map((item) => (
              <p key={item.id} className="text-sm text-[#53665c]">
                {item.room} · {item.element} · {item.condition}
                {item.photo_urls?.map((url, index) => (
                  <a
                    key={url}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="ml-2 text-[#a17b35] underline"
                  >
                    Photo {index + 1}
                  </a>
                ))}
              </p>
            ))}
          </div>
          <p className="mt-2 text-sm text-[#718077]">
            {inventory.signatures.length
              ? inventory.signatures
                  .map(
                    (s) =>
                      `${s.signer_name} (${s.signer_role}) signé le ${new Date(s.signed_at).toLocaleString("fr-FR")}`,
                  )
                  .join(" · ")
              : "Aucune signature pour le moment."}
          </p>
          {(user?.role === "owner" || user?.role === "tenant") && !signed && (
            <>
              <p className="mt-4 text-xs font-semibold">
                Dessinez votre signature
              </p>
              <canvas
                ref={canvasRef}
                width={720}
                height={180}
                onPointerDown={start}
                onPointerMove={move}
                onPointerUp={() => {
                  drawing.current = false;
                }}
                onPointerCancel={() => {
                  drawing.current = false;
                }}
                className="mt-2 h-32 w-full touch-none rounded-lg border bg-[#fbfcfa]"
              />
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => {
                    const ctx = canvasRef.current?.getContext("2d");
                    ctx?.clearRect(0, 0, 720, 180);
                    hasInk.current = false;
                  }}
                  className="rounded-lg border px-3 py-2 text-sm"
                >
                  Effacer
                </button>
                <button
                  disabled={busy || inventory.items.length === 0}
                  onClick={() => void sign()}
                  className="rounded-lg bg-[#153a34] px-4 py-2 text-sm font-bold text-white"
                >
                  Signer
                </button>
              </div>
            </>
          )}
        </section>
      )}
    </article>
  );
}
