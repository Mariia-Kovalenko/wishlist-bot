
import dotenv from "dotenv";
import { Bot, session } from "grammy";
import { conversations } from "@grammyjs/conversations";
import { createConversation } from "@grammyjs/conversations";
import { viewWishlistConversation, createWishlistConversation } from "./conversations.js";
import connectDB from "./db.js";

dotenv.config();
const bot = new Bot(process.env.BOT_TOKEN); 
bot.use(session());
bot.use(conversations());

bot.use(createConversation(viewWishlistConversation));
bot.use(createConversation(createWishlistConversation));

// set commands
await bot.api.setMyCommands([
    { command: "start", description: "Start the bot" },
    { command: "wishlist", description: "View your wishlists" },
    { command: "create", description: "Create a new wishlist" },
  ]);

bot.command("start", (ctx) => {
    console.log(ctx.message);
    ctx.reply("Welcome to bot!");
});

// connect to MongoDB
connectDB();

bot.command("start", async (ctx) => {
    await ctx.reply("Welcome to bot!");
});

// view wishlists conversation
bot.command("wishlist", async (ctx) => {
    await ctx.conversation.enter("viewWishlistConversation");
});

// create wishlist conversation
bot.command("create", async (ctx) => {
    await ctx.conversation.enter("createWishlistConversation");
});

bot.start();