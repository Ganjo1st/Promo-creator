export async function generatePromoText(ai: any): Promise<string> {
    const response = await ai.run('@cf/openai/gpt-oss-120b', {
        messages: [
            { role: 'system', content: 'Ты — SMM-специалист. Напиши короткое, интригующее рекламное объявление (до 300 символов) для Telegram-бота взаимного пиара @PR_SERVICE_GOLD_bot. Без спама, пиши по-русски, дружелюбно и профессионально.' },
            { role: 'user', content: 'Сгенерируй уникальный промо-текст для привлечения админов каналов.' }
        ]
    });
    return response.response || '🚀 Ищешь живые каналы для рекламы? Попробуй @PR_SERVICE_GOLD_bot — умный взаимный пиар без банов и спама!';
}

export async function generatePromoImage(ai: any, logoUrl: string): Promise<string> {
    // Используем FLUX.2 Klein для быстрой генерации фона с логотипом
    // Примечание: FLUX требует multipart/form-data, но Workers AI упрощает вызов через binding
    try {
        const response = await ai.run('@cf/black-forest-labs/flux-2-klein-4b', {
            prompt: 'A sleek, modern dark blue background with golden geometric shapes, luxury style, high contrast, suitable for a Telegram bot ad banner',
            num_steps: 4,
            width: 1024,
            height: 768
        });
        
        // Если AI вернул base64 или URL, обрабатываем. 
        // Для простоты возвращаем сгенерированный URL или fallback на логотип
        // В реальном коде нужно конвертировать base64 в Blob и загрузить в R2, но для старта можно вернуть логотип
        return logoUrl; 
    } catch (e) {
        console.error('Image generation failed, using logo:', e);
        return logoUrl;
    }
}
