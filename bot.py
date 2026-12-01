import asyncio
import os
import random
from dotenv import load_dotenv
from aiogram import Bot, Dispatcher, F
from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton, CallbackQuery
from aiogram.enums import ParseMode
from aiogram.client.default import DefaultBotProperties

load_dotenv()

BOT_TOKEN = os.getenv("BOT_TOKEN")
CHANNEL_ID = int(os.getenv("CHANNEL_ID", "-1005930265629"))
PROMO_BOT = os.getenv("PROMO_BOT_USERNAME", "@PR_SERVICE_GOLD_bot")
IMAGE_PATH = os.getenv("PROMO_IMAGE_PATH", "logo.jpg")

if not BOT_TOKEN:
    raise ValueError("BOT_TOKEN не задан в .env или GitHub Secrets")

bot = Bot(token=BOT_TOKEN, default=DefaultBotProperties(parse_mode=ParseMode.HTML))
dp = Dispatcher()

SAFE_CHATS = [
    "https://t.me/chat1",
    "https://t.me/chat2",
    "https://t.me/chat3",
]

def generate_promo():
    caption = (
        "🚀 <b>Раскрутите свой канал бесплатно!</b>\n\n"
        f"Бот {PROMO_BOT} — безопасный взаимо-пиар для каналов от 50 подписчиков.\n"
        "🔹 Бесплатно\n🔹 Автоматически\n🔹 Без бана\n\n"
        "👇 <b>Нажмите кнопку ниже, чтобы начать</b>"
    )
    return caption, random.choice(SAFE_CHATS)

@dp.callback_query(F.data == "approve")
async def approve(callback: CallbackQuery):
    await callback.answer("Утверждено")
    await callback.message.edit_reply_markup(reply_markup=None)
    await send_new_promo()

@dp.callback_query(F.data == "reject")
async def reject(callback: CallbackQuery):
    await callback.answer("Отклонено")
    await callback.message.delete()
    await send_new_promo()

async def send_new_promo():
    caption, chat_link = generate_promo()
    kb = InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text="✅ Утверждаю", callback_data="approve")],
        [InlineKeyboardButton(text="❌ Отклоняю", callback_data="reject")],
        [InlineKeyboardButton(text="📢 Чат для постинга", url=chat_link)],
    ])
    if os.path.exists(IMAGE_PATH):
        from aiogram.types import FSInputFile
        photo = FSInputFile(IMAGE_PATH)
        await bot.send_photo(CHANNEL_ID, photo=photo, caption=caption, reply_markup=kb)
    else:
        await bot.send_message(CHANNEL_ID, caption, reply_markup=kb, disable_web_page_preview=True)

async def main():
    await send_new_promo()
    await dp.start_polling(bot)

if __name__ == "__main__":
    asyncio.run(main())
