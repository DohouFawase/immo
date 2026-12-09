"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ArrowLeft, LoaderCircle, MessageCircle, Plus, Send } from "lucide-react";
import {
  fetchConversationMessages,
  fetchConversations,
  openConversation,
  sendConversationMessage,
  type ChatMessage,
  type ConversationSummary,
} from "@/actions/messaging/messageActions";
import { readCurrentUser } from "@/data/currentUser";
import type { AuthUser } from "@/actions/auth";
import { getEcho } from "@/lib/echo";

const roleLabels: Record<AuthUser["role"], string> = {
  owner: "Propriétaire",
  agent: "Agent immobilier",
  broker: "Démarcheur immobilier",
  developer: "Promoteur",
  tenant: "Locataire",
};

export default function MessagingWorkspace() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeConversationId, setActiveConversationId] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [recipientEmail, setRecipientEmail] = useState("");
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [showNewConversation, setShowNewConversation] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const conversationsRef = useRef<ConversationSummary[]>([]);

  useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);

  const refreshConversations = useCallback(async () => {
    try {
      setConversations(await fetchConversations());
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Impossible de charger les conversations.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const loadUser = window.setTimeout(() => {
      const currentUser = readCurrentUser();
      setUser(currentUser);
      if (currentUser) void refreshConversations();
      else {
        setLoading(false);
        setError("Connectez-vous pour accéder à la messagerie.");
      }
    }, 0);
    return () => window.clearTimeout(loadUser);
  }, [refreshConversations]);

  useEffect(() => {
    if (!user) return;
    const echo = getEcho();
    if (!echo) return;
    const channelName = `chat.${user.id}`;
    echo.channel(channelName).listen(".message.sent", (message: ChatMessage) => {
      const existing = conversationsRef.current.find((conversation) => conversation.id === message.conversation_id);
      if (!existing) {
        void refreshConversations();
      } else {
        const isActive = activeConversationId === message.conversation_id;
        const updated: ConversationSummary = {
          ...existing,
          last_message: message,
          unread_count: isActive || message.sender_id === user.id
            ? existing.unread_count
            : existing.unread_count + 1,
          updated_at: message.created_at,
        };
        setConversations((current) => [updated, ...current.filter((conversation) => conversation.id !== message.conversation_id)]);
      }
      if (activeConversationId === message.conversation_id) {
        setMessages((current) => current.some((item) => item.id === message.id) ? current : [...current, message]);
      }
    });
    return () => echo.leave(channelName);
  }, [user, activeConversationId, refreshConversations]);

  useEffect(() => {
    if (!user || !activeConversationId) {
      return;
    }
    let cancelled = false;
    const loadMessages = window.setTimeout(() => {
      setMessagesLoading(true);
      void fetchConversationMessages(activeConversationId)
        .then((items) => {
          if (!cancelled) setMessages(items);
        })
        .catch((reason: unknown) => {
          if (!cancelled) setError(reason instanceof Error ? reason.message : "Impossible de charger les messages.");
        })
        .finally(() => {
          if (!cancelled) setMessagesLoading(false);
        });
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(loadMessages);
    };
  }, [user, activeConversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const activeConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === activeConversationId) ?? null,
    [conversations, activeConversationId],
  );

  const selectConversation = (conversationId: string) => {
    setActiveConversationId(conversationId);
    setMessages([]);
    setConversations((current) => current.map((conversation) => conversation.id === conversationId
      ? { ...conversation, unread_count: 0 }
      : conversation));
  };

  const createConversation = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || !recipientEmail.trim()) return;
    setError("");
    try {
      const conversation = await openConversation(recipientEmail.trim());
      setConversations((current) => [conversation, ...current.filter((item) => item.id !== conversation.id)]);
      setActiveConversationId(conversation.id);
      setRecipientEmail("");
      setShowNewConversation(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Impossible d’ouvrir la conversation.");
    }
  };

  const sendMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || !activeConversationId || !draft.trim() || sending) return;
    const body = draft.trim();
    setSending(true);
    setError("");
    try {
      const message = await sendConversationMessage(activeConversationId, body);
      setMessages((current) => current.some((item) => item.id === message.id) ? current : [...current, message]);
      setConversations((current) => current.map((conversation) => conversation.id === activeConversationId
        ? { ...conversation, last_message: message, updated_at: message.created_at }
        : conversation));
      setDraft("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "L’envoi du message a échoué.");
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-[#a17b35]">Échanges privés</p>
          <h1 className="mt-2 text-2xl font-bold text-[#193b34]">Messagerie</h1>
          <p className="mt-1 text-sm text-[#77857c]">Échangez en direct avec les personnes qui utilisent ImmoGest.</p>
        </div>
        <button type="button" onClick={() => setShowNewConversation((value) => !value)} className="inline-flex items-center gap-2 rounded-xl bg-[#153a34] px-4 py-3 text-xs font-bold text-white hover:bg-[#24584e]"><Plus size={16} /> Nouveau message</button>
      </header>

      {showNewConversation && <form onSubmit={createConversation} className="flex flex-col gap-3 rounded-2xl border border-[#e5ebe4] bg-white p-4 sm:flex-row sm:items-end">
        <label className="flex-1 text-xs font-semibold text-[#334b42]">Adresse e-mail du destinataire
          <input type="email" required value={recipientEmail} onChange={(event) => setRecipientEmail(event.target.value)} placeholder="contact@exemple.com" className="mt-2 w-full rounded-xl border border-[#dfe6df] px-4 py-3 text-sm outline-none focus:border-[#337165]" />
        </label>
        <button type="submit" className="rounded-xl bg-[#eaf1e9] px-4 py-3 text-xs font-bold text-[#28675b]">Ouvrir la conversation</button>
      </form>}

      {error && <p role="alert" className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="grid min-h-[620px] overflow-hidden rounded-2xl border border-[#e5ebe4] bg-white lg:grid-cols-[330px_minmax(0,1fr)]">
        <aside className={`border-b border-[#edf0eb] lg:border-b-0 lg:border-r ${activeConversationId ? "hidden lg:block" : ""}`}>
          <div className="border-b border-[#edf0eb] px-5 py-4"><h2 className="font-bold text-[#193b34]">Conversations</h2><p className="mt-1 text-xs text-[#87928b]">{conversations.length} échange(s)</p></div>
          {loading ? <div className="flex justify-center p-8"><LoaderCircle className="animate-spin text-[#337165]" size={20} /></div>
            : conversations.length === 0 ? <div className="px-6 py-12 text-center"><MessageCircle className="mx-auto text-[#91a097]" size={24} /><p className="mt-3 text-sm font-semibold text-[#52645a]">Aucune conversation</p><p className="mt-1 text-xs leading-5 text-[#87928b]">Commencez un échange avec l’adresse e-mail d’un utilisateur inscrit.</p></div>
              : <ul className="max-h-[560px] overflow-y-auto">{conversations.map((conversation) => <li key={conversation.id}>
                <button type="button" onClick={() => selectConversation(conversation.id)} className={`w-full border-b border-[#f0f2ee] px-4 py-4 text-left transition hover:bg-[#f8faf7] ${activeConversationId === conversation.id ? "bg-[#f3f8f3]" : ""}`}>
                  <span className="flex items-center justify-between gap-2"><span className="truncate text-sm font-bold text-[#193b34]">{conversation.participant.name || conversation.participant.email}</span>{conversation.unread_count > 0 && <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[#337165] text-[10px] font-bold text-white">{conversation.unread_count}</span>}</span>
                  <span className="mt-1 block truncate text-xs text-[#718078]">{conversation.property?.title ? `${conversation.property.title} · ` : ""}{conversation.last_message?.body || "Aucun message pour le moment"}</span>
                  {conversation.participant.role && <span className="mt-2 block text-[10px] text-[#9aa69f]">{roleLabels[conversation.participant.role]}</span>}
                </button>
              </li>)}</ul>}
        </aside>

        <div className={`flex min-h-[620px] min-w-0 flex-col ${!activeConversationId ? "hidden lg:flex" : ""}`}>
          {activeConversation ? <>
            <header className="flex items-center gap-3 border-b border-[#edf0eb] px-4 py-4 sm:px-6">
              <button type="button" aria-label="Retour aux conversations" onClick={() => { setActiveConversationId(""); setMessages([]); }} className="grid size-9 place-items-center rounded-lg text-[#64736a] hover:bg-[#f3f6f2] lg:hidden"><ArrowLeft size={17} /></button>
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#eaf1e9] text-sm font-bold text-[#28675b]">{(activeConversation.participant.name || activeConversation.participant.email).slice(0, 1).toUpperCase()}</span>
              <span className="min-w-0"><b className="block truncate text-sm text-[#193b34]">{activeConversation.participant.name || activeConversation.participant.email}</b><small className="text-xs text-[#87928b]">{activeConversation.participant.email}{activeConversation.property ? ` · ${activeConversation.property.title}` : ""}</small></span>
            </header>
            <div className="flex-1 space-y-3 overflow-y-auto bg-[#fafbf9] px-4 py-5 sm:px-6">
              {messagesLoading ? <div className="flex justify-center p-8"><LoaderCircle className="animate-spin text-[#337165]" size={20} /></div>
                : messages.length === 0 ? <p className="py-12 text-center text-sm text-[#87928b]">Envoyez le premier message pour démarrer cet échange.</p>
                  : messages.map((message) => {
                    const own = message.sender_id === user?.id;
                    return <div key={message.id} className={`flex ${own ? "justify-end" : "justify-start"}`}><div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm sm:max-w-[72%] ${own ? "rounded-br-md bg-[#153a34] text-white" : "rounded-bl-md border border-[#e5ebe4] bg-white text-[#334b42]"}`}><p className="whitespace-pre-wrap break-words">{message.body}</p><time className={`mt-1 block text-right text-[10px] ${own ? "text-white/60" : "text-[#9aa69f]"}`}>{new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(new Date(message.created_at))}</time></div></div>;
                  })}
              <div ref={bottomRef} />
            </div>
            <form onSubmit={sendMessage} className="flex items-end gap-3 border-t border-[#edf0eb] bg-white p-4 sm:px-6">
              <label className="sr-only" htmlFor="chat-message">Votre message</label>
              <textarea id="chat-message" rows={1} maxLength={4000} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} placeholder="Écrivez votre message…" className="max-h-32 min-h-12 flex-1 resize-y rounded-xl border border-[#dfe6df] px-4 py-3 text-sm text-[#193b34] outline-none focus:border-[#337165]" />
              <button type="submit" disabled={sending || !draft.trim()} aria-label="Envoyer le message" className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#153a34] text-white transition hover:bg-[#24584e] disabled:cursor-not-allowed disabled:opacity-40">{sending ? <LoaderCircle className="animate-spin" size={18} /> : <Send size={18} />}</button>
            </form>
          </> : <div className="flex flex-1 flex-col items-center justify-center px-8 text-center"><span className="grid size-14 place-items-center rounded-2xl bg-[#edf4ed] text-[#337165]"><MessageCircle size={25} /></span><h2 className="mt-4 font-bold text-[#193b34]">Vos échanges en un seul endroit</h2><p className="mt-2 max-w-sm text-sm leading-6 text-[#77857c]">Choisissez une conversation ou écrivez à l’adresse e-mail d’un utilisateur inscrit sur ImmoGest.</p></div>}
        </div>
      </div>
    </section>
  );
}
