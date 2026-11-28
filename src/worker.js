import { Bot, webhookCallback } from "grammy";
import { generatePromo } from "./promo-generator.js";
import { saveDraft, updateDraftMessageId, approveDraft, rejectDraft, getDraft, recordPlacement } from "./promo-db.js";

const MAIN_CHANNEL_ID = "@Novikon_news";
const SUPER_ADMIN_ID = 8738221550;

// ВАЖНО: создайте канал "Продвижение +" и добавьте бота админом.
// Вставьте сюда username или ID канала:
const PROMO_CHANNEL_ID = "@Vash_Prodvizhenie_Plus"; // <-- ЗАМЕНИТЕ

export default {
  async fetch(request, env, ctx) {
    const bot = new Bot(env.BOT_TOKEN, { botInfo: JSON.parse(env.BOT_INFO) });

    // --- Существующие функции (isSubscribed, getMainMenu) оставьте как были ---
    // ... (скопируйте из вашего текущего кода) ...

    // ===== НОВОЕ: генерация и отправка на утверждение =====
    async function sendPromoForApproval(env, bot, previousText = null) {
      const promoText = await generatePromo(env, previousText);
      const draftId = await saveDraft(env, promoText);

      const sent = await bot.api.sendMessage(
        PROMO_CHANNEL_ID,
        `📝 **Черновик промо #${draftId}**\n\n${promoText}`,
        {
          parse_mode: "HTML",
          reply_markup: {
            inline_keyboard: [[
              { text: "✅ Утверждаю", callback_data: `promo_approve_${draftId}` },
              { text: "❌ Отклоняю", callback_data: `promo_reject_${draftId}` }
            ]]
          }
        }
      );

      await updateDraftMessageId(env, draftId, sent.message_id);
      return draftId;
    }

    // ===== Команда запуска (только супер-админ) =====
    bot.command("genpromo", async (ctx) => {
      if (ctx.from.id !== SUPER_ADMIN_ID) return;
      await ctx.reply("Генерирую промо...");
      await sendPromoForApproval(env, bot, null);
    });

    // ===== Обработка ✅ Утверждаю =====
    bot.callbackQuery(/^promo_approve_(\d+)$/, async (ctx) => {
      if (ctx.from.id !== SUPER_ADMIN_ID) {
        return ctx.answerCallbackQuery({ text: "Нет прав", show_alert: true });
      }
      const draftId = parseInt(ctx.match[1]);
      const draft = await getDraft(env, draftId);
      if (!draft || draft.status !== "pending") {
        return ctx.answerCallbackQuery({ text: "Уже обработано", show_alert: true });
      }

      await approveDraft(env, draftId);

      // Публикуем УТВЕРЖДЁННЫЙ текст в ваш канал "Продвижение +"
      // (это безопасно: бот — админ этого канала)
      try {
        const published = await bot.api.sendMessage(PROMO_CHANNEL_ID, draft.text);
        await recordPlacement(env, draftId, PROMO_CHANNEL_ID);

        // Убираем кнопки у исходного черновика и помечаем как опубликованный
        await ctx.editMessageReplyMarkup({ reply_markup: undefined }).catch(() => {});
        await ctx.answerCallbackQuery({ text: "✅ Опубликовано в канале" });

        // Сразу генерируем следующее промо
        await ctx.reply("Генерирую следующий вариант...");
        await sendPromoForApproval(env, bot, draft.text);
      } catch (e) {
        await ctx.answerCallbackQuery({ text: "Ошибка публикации: " + e.message, show_alert: true });
      }
    });

    // ===== Обработка ❌ Отклоняю =====
    bot.callbackQuery(/^promo_reject_(\d+)$/, async (ctx) => {
      if (ctx.from.id !== SUPER_ADMIN_ID) {
        return ctx.answerCallbackQuery({ text: "Нет прав", show_alert: true });
      }
      const draftId = parseInt(ctx.match[1]);
      const draft = await getDraft(env, draftId);
      if (!draft || draft.status !== "pending") {
        return ctx.answerCallbackQuery({ text: "Уже обработано", show_alert: true });
      }

      await rejectDraft(env, draftId);
      await ctx.editMessageReplyMarkup({ reply_markup: undefined }).catch(() => {});
      await ctx.answerCallbackQuery({ text: "❌ Отклонено. Генерирую новое." });

      // Генерируем новое промо, передавая отклонённый текст как "антипример"
      await sendPromoForApproval(env, bot, draft.text);
    });

    // ===== Поиск площадок (только выдача списка, БЕЗ автоотправки) =====
    bot.command("findsites", async (ctx) => {
      if (ctx.from.id !== SUPER_ADMIN_ID) return;

      // Простой список площадок для РУЧНОГО размещения.
      // В реальности можно расширить через Apify Telegram Search Scraper,
      // но авто-постинг туда — бан.
      const sites = [
        { name: "Каталоги ботов", hint: "BotList, BotStore — регистрация бесплатна" },
        { name: "Тематические чаты владельцев каналов", hint: "Ищите в поиске Telegram: 'взаимный пиар', 'SMM обмен'. Вступайте и общайтесь, не спамьте." },
        { name: "Ваш собственный канал", hint: "Закрепите пост с @PR-Service_Gold" }
      ];

      let text = "🔍 **Площадки для ручного размещения:**\n\n";
      sites.forEach((s, i) => {
        text += `${i + 1}. **${s.name}**\n   ${s.hint}\n\n`;
      });
      text += "⚠️ Автоматическая отправка в чужие чаты/каналы = мгновенный бан. Только ручное размещение или взаимный пиар по договорённости.";

      await ctx.reply(text, { parse_mode: "HTML" });
    });

    // --- Ваши существующие обработчики (start, check_main_sub, my_chat_member и т.д.) ---
    // ... (оставьте без изменений, они не конфликтуют) ...

    return webhookCallback(bot, "cloudflare-mod")(request);
  },
};
