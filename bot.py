import asyncio
import os
import random
from aiogram import Bot, Dispatcher, F
from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton, CallbackQuery, Message
from aiogram.filters import Command
from aiogram.enums import ParseMode

# Токен вашего бота-администратора
BOT_TOKEN = "ВАШ_ТОКЕН_ЗДЕСЬ"
CHANNEL_ID = -1005930265629

bot = Bot(token=BOT_TOKEN)
dp = Dispatcher()

# Список безопасных чатов для ротации (пример, дополните вручную или через парсер)
SAFE_CHATS = [
    "https://t.me/chat1", "https://t.me/chat2", 
    "https://t.me/chat3", "https://t.me/chat4"
]

# Генератор промо (текст + картинка)
async def generate_promo():
    caption = (
        "🚀 <b>Хотите раскрутить свой канал?</b>\n\n"
        "Бот <b>@PR_SERVICE_GOLD_bot</b> — это безопасный взаимо-пиар для каналов от 50 подписчиков.\n"
        "🔹 Бесплатно\n🔹 Автоматически\n🔹 Без бана\n\n"
        "👇 <b>Нажмите кнопку ниже, чтобы начать</b>"
    )
    # Используйте file_id загруженной картинки или путь к файлу
    photo = "AgACAgIAAxkBAAIB..." # замените на ваш file_id лого
    return caption, photo

# Обработчик кнопки "Утверждаю"
@dp.callback_query(F.data == "approve")
async def approve_promo(callback: CallbackQuery):
    await callback.answer("Утверждено")
    # Убираем кнопки и оставляем сообщение как подтвержденное
    await callback.message.edit_reply_markup(reply_markup=None)
    # Генерируем новое
    await send_new_promo()

# Обработчик кнопки "Отклоняю"
@dp.callback_query(F.data == "reject")
async def reject_promo(callback: CallbackQuery):
    await callback.answer("Отклонено")
    await callback.message.delete()
    await send_new_promo()

# Функция отправки нового промо в канал
async def send_new_promo():
    caption, photo = await generate_promo()
    chat_link = random.choice(SAFE_CHATS)
    
    # Кнопки управления
    keyboard = InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text="✅ Утверждаю", callback_data="approve")],
        [InlineKeyboardButton(text="❌ Отклоняю", callback_data="reject")],
        [InlineKeyboardButton(text="📢 Перейти в чат для постинга", url=chat_link)]
    ])
    
    await bot.send_photo(
        chat_id=CHANNEL_ID,
        photo=photo,
        caption=caption,
        reply_markup=keyboard,
        parse_mode=ParseMode.HTML
    )

# Запуск
async def main():
    await bot.send_message(CHANNEL_ID, "Бот запущен. Ожидание промо...")
    await dp.start_polling(bot)

if __name__ == "__main__":
    asyncio.run(main())
