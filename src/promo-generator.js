// Генерация промо для PR-Service_Gold через Cloudflare Workers AI
export async function generatePromo(env, previousText = null) {
  const systemPrompt = `Ты — копирайтер. Пиши короткие (2-4 предложения) посты для Telegram.
Стиль: дружелюбный, без спама, без капса, без эмодзи-мусора.
Задача: пригласить владельцев Telegram-каналов (от 50 подписчиков) в бота @PR-Service_Gold для взаимного пиара.
В посте должна быть ссылка https://t.me/PR-Service_Gold
Не используй слова "спам", "рассылка", "накрутка".
Сделай акцент на бесплатности и автоматической проверке подписчиков.`;

  let userPrompt = "Сгенерируй один вариант промо-поста.";
  if (previousText) {
    userPrompt = `Предыдущий вариант отклонён. Вот он:\n"""${previousText}"""\nСгенерируй НОВЫЙ вариант, не похожий на предыдущий. Другая структура, другой заход.`;
  }

  const response = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ],
    max_tokens: 250,
    temperature: 0.9
  });

  // Workers AI возвращает { response: "текст" } для этой модели
  const text = response.response?.trim() || response.result?.response?.trim();
  if (!text) throw new Error("AI не вернул текст");
  return text;
}
