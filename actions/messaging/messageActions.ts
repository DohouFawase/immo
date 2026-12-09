import apiClient from "@/lib/axios";
import { getApiErrorMessage, unwrapApiResource } from "@/actions/apiErrors";
import type { AuthUser } from "@/actions/auth";

export type ChatParticipant = {
  id: string;
  name: string;
  email: string;
  role: AuthUser["role"];
};

export type ChatMessage = {
  id: string;
  conversation_id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  read_at: string | null;
  created_at: string;
  sender?: ChatParticipant;
};

export type ConversationSummary = {
  id: string;
  participant: ChatParticipant;
  property: { id: string; title: string } | null;
  last_message: Pick<ChatMessage, "id" | "sender_id" | "body" | "created_at"> | null;
  unread_count: number;
  updated_at: string;
};

export async function fetchConversations(): Promise<ConversationSummary[]> {
  try {
    const response = await apiClient.get("/conversations");
    return (response.data?.data ?? []) as ConversationSummary[];
  } catch (error) {
    throw new Error(getApiErrorMessage(error));
  }
}

export async function openConversation(recipientEmail: string, propertyId?: string): Promise<ConversationSummary> {
  try {
    const response = await apiClient.post("/conversations", {
      recipient_email: recipientEmail,
      ...(propertyId ? { property_id: propertyId } : {}),
    });
    return unwrapApiResource<ConversationSummary>(response.data);
  } catch (error) {
    throw new Error(getApiErrorMessage(error));
  }
}

export async function fetchConversationMessages(conversationId: string): Promise<ChatMessage[]> {
  try {
    const response = await apiClient.get(`/conversations/${conversationId}/messages`);
    return (response.data?.data ?? []) as ChatMessage[];
  } catch (error) {
    throw new Error(getApiErrorMessage(error));
  }
}

export async function sendConversationMessage(conversationId: string, body: string): Promise<ChatMessage> {
  try {
    const response = await apiClient.post(`/conversations/${conversationId}/messages`, {
      body,
    });
    return unwrapApiResource<ChatMessage>(response.data);
  } catch (error) {
    throw new Error(getApiErrorMessage(error));
  }
}
