export async function saveDraft(env, text) {
  const result = await env.DB.prepare(
    "INSERT INTO promo_drafts (text) VALUES (?) RETURNING id"
  ).bind(text).first();
  return result.id;
}

export async function updateDraftMessageId(env, draftId, messageId) {
  await env.DB.prepare(
    "UPDATE promo_drafts SET message_id = ? WHERE id = ?"
  ).bind(messageId, draftId).run();
}

export async function approveDraft(env, draftId) {
  await env.DB.prepare(
    "UPDATE promo_drafts SET status = 'approved', approved_at = unixepoch() WHERE id = ?"
  ).bind(draftId).run();
}

export async function rejectDraft(env, draftId) {
  await env.DB.prepare(
    "UPDATE promo_drafts SET status = 'rejected', rejected_at = unixepoch() WHERE id = ?"
  ).bind(draftId).run();
}

export async function getDraft(env, draftId) {
  return await env.DB.prepare("SELECT * FROM promo_drafts WHERE id = ?").bind(draftId).first();
}

export async function recordPlacement(env, draftId, chatId) {
  await env.DB.prepare(
    "INSERT INTO promo_placements (draft_id, chat_id) VALUES (?, ?)"
  ).bind(draftId, chatId).run();
}
