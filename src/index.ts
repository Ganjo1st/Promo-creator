import { Telegraf } from 'telegraf';
import { generatePromoText, generatePromoImage } from './ai_helper';

export interface Env {
    BOT_TOKEN: string;
    TARGET_CHANNEL_ID: string;
    LOGO_URL: string;
    PARTNER_BOT_LINK: string;
    AI: any; // Cloudflare Workers AI binding
}

// Глобальный объект для хранения контекста (в продакшене лучше использовать KV, но для простоты кода используем глобал, т.к. воркеры перезапускаются)
let currentPromoData: { text: string; imageUrl?: string; messageId: number } | null = null;

export default {
    async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
        const bot = new Telegraf(env.BOT_TOKEN);
        
        // 1. Обработка кнопок Утвердить/Отклонить
        bot.action('approve_promo', async (ctx) => {
            await ctx.answerCbQuery('✅ Промо утверждено!');
            if (currentPromoData) {
                // Оставляем сообщение, убираем кнопки, логируем
                await ctx.editMessageReplyMarkup(undefined);
                await ctx.reply('✅ Промо утверждено. Готово к ручной публикации или следующей генерации.');
                // Здесь можно вызвать функцию публикации, если нужно
            } else {
                await ctx.reply('Ошибка: данные промо устарели.');
            }
        });

        bot.action('reject_promo', async (ctx) => {
            await ctx.answerCbQuery('❌ Отклонено. Генерирую новое...');
            // Удаляем сообщение
            await ctx.deleteMessage();
            // Запускаем генерацию заново
            await triggerGeneration(env, bot);
        });

        // 2. Обработка Webhook
        await bot.handleUpdate(await request.json());
        return new Response('OK');
    },

    // 3. Cron-триггер для автоматической генерации
    async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
        // Создаем экземпляр бота внутри события
        const bot = new Telegraf(env.BOT_TOKEN);
        await triggerGeneration(env, bot);
    }
};

// Вспомогательная функция генерации
async function triggerGeneration(env: Env, bot: Telegraf) {
    try {
        const aiText = await generatePromoText(env.AI);
        // Генерация картинки (если нужно, можно использовать FLUX в Workers AI)
        const aiImage = await generatePromoImage(env.AI, env.LOGO_URL);
        
        const caption = `${aiText}\n\n🤖 @PR_SERVICE_GOLD_bot`;

        // Отправляем в канал "Продвижение +"
        const sentMessage = await bot.telegram.sendPhoto(
            env.TARGET_CHANNEL_ID,
            { url: aiImage },
            {
                caption: caption,
                parse_mode: 'HTML',
                reply_markup: {
                    inline_keyboard: [
                        [
                            { text: '✅ Утверждаю', callback_data: 'approve_promo' },
                            { text: '❌ Отклоняю', callback_data: 'reject_promo' }
                        ]
                    ]
                }
            }
        );

        currentPromoData = { text: caption, imageUrl: aiImage, messageId: sentMessage.message_id };
    } catch (e) {
        console.error('Generation error:', e);
    }
}
