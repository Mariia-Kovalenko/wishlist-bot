import { wishlists } from "./mocks.js";
import { InlineKeyboard } from "grammy";
import Wishlist from "./models/Wishlist.js";
import { getUserOrCreate, createOrGetWishlist } from "./helpers.js";
import {deleteWishlistFromDB} from './db.js';

export const viewWishlistConversation = async (conversation, ctx) => {
    console.log('enter viewWishlistConversation');
    ctx.session = ctx.session || {};
    if (!ctx.session.wishlists) ctx.session.wishlists = [];

    // get user to find wishlists for
    const userId = ctx.from.id;
    const userName = ctx.from.username;

    // Check if user exists
    let user = await getUserOrCreate(ctx, userId, userName);

    // send wishlists to user
       const hasWishlists = await showWishlists(user);
       if (!hasWishlists) {
           return; // Exit the conversation if no wishlists found
       }

    async function showWishlists(user) {
        const keyboard = new InlineKeyboard();
        // find wishlists for user
        try {
            const wishlists = await Wishlist.find({user});
            // if empty, show message with prompt
            if (!wishlists.length) {
                await ctx.reply("You have no wishlists yet. Use command /create to create your first wishlist!");
                return false;
            }
            wishlists.forEach(wishlist => {
                keyboard.row().text(wishlist.name, `wishlist:${wishlist.id}`).text('🗑', `delete:${wishlist.id}`);
            });
            keyboard.row().text('Exit conversation', 'exit:conversation');
        } catch (err) {
            console.log('err')
        }
        await ctx.reply("Here are your wishlists:", {
            reply_markup: keyboard,
        });
    }

    async function showItems(wishlist) {
        const keyboard = new InlineKeyboard();
        
        wishlist.items.forEach(item => {
            keyboard.row().text(item.name, `item:${item.id}`).text('✏️', `edit:${item.id}`).text('🗑', `delete:${item.id}`);
        });

        // Add single "Back" button at the end
        keyboard.row().text('🔙 Back to Wishlists', 'back:wishlists');
        keyboard.row().text('Exit conversation', 'exit:conversation');

        await ctx.reply("Select an item to view details:", {
            reply_markup: keyboard,
            parse_mode: 'Markdown'
        });
    }

    async function showWishlistItem(item) {
        const keyboard = new InlineKeyboard();
        
        await ctx.reply(
            `📝 **${item.name}**\n${item.description}`,
            { parse_mode: 'Markdown' }
        );
        
        keyboard.row().text('🔙 Back to Items', `back:${item.wishlistId}`);
        keyboard.row().text('Exit conversation', 'exit:conversation');
        // Ensure message text is not empty when sending the reply_markup
        await ctx.reply("Choose an option below:", {
            reply_markup: keyboard,
        });
    }

    // function to edit item
    async function editItem(item) {
        await ctx.reply(`Enter new item name for ${item.name}:`);
        const cbItemName = await conversation.waitFor("message:text");
        const itemName = cbItemName.message?.text || "";
        item.name = itemName;

        // prompt for new item description
        await ctx.reply(`Enter new item description for ${item.name}:`);
        const cbItemDesc = await conversation.waitFor("message:text");
        const itemDescription = cbItemDesc.message?.text || "";

        // TODO: update item
        await ctx.reply("Item edited successfully.");
    }

    // delete wishlist
    async function deleteWishlist(id) {
        const wishlistToDelete = Wishlist.findById(id);
        await ctx.reply(`Are you sure you want to delete wishlist ${wishlistToDelete.name}?`);
        const cbDeleteWishlist = await conversation.waitFor("callback_query:data");
        const command = cbDeleteWishlist.callbackQuery?.data;
        if (command === `delete:${wishlistToDelete.id}`) {
            await deleteWishlistFromDB(wishlistToDelete.id);
            await ctx.reply("Wishlist deleted successfully.");
        }
    }

    while (true) {
        // Wait specifically for callback data updates
        const cb = await conversation.waitFor("callback_query:data");
        const data = cb.callbackQuery?.data || "";
        console.log('data', data);
        const [command, id] = data.split(":");

        console.log('command', command, 'id', id);

        // for wishlists
        if (command === "wishlist") {
            console.log('target wishlist', id)
            const wishlist = wishlists.find(w => w.id === parseInt(id));
            if (wishlist) {
                // Send items as buttons
                await showItems(wishlist);
                continue;
            }
        }

        // for wishlist items
        if (command === "item") {
            const wishlist = wishlists.find(w => w.items.some(it => it.id === parseInt(id)));
            if (wishlist) {
                const item = wishlist.items.find(it => it.id === parseInt(id));
                if (item) {
                    await showWishlistItem(item);
                }
            }
        }

        if (command === "edit") {
            const wishlist = wishlists.find(w => w.items.some(it => it.id === parseInt(id)));
            if (wishlist) {
                const item = wishlist.items.find(it => it.id === parseInt(id));
                if (item) {
                    await editItem(item);
                    return;
                }
            }
        }

        if (command === "back") {
            console.log('back to ', id);
            if (id === "wishlists") {
                await showWishlists();
            } else {
                const wishlist = wishlists.find(w => w.id === parseInt(id));
                if (wishlist) {
                    await showItems(wishlist);
                }
            }
        }

        if (command === "delete") {
            const wishlistToDelete = wishlists.find(w => w.id === parseInt(id));
            await deleteWishlist(wishlistToDelete);
        }

        if (command === "exit") {
            await ctx.reply("Conversation exited.");
            return;
        }
    }
};

export const createWishlistConversation = async (conversation, ctx) => {
    console.log('enter createWishlistConversation', ctx.session);
    ctx.session = ctx.session || {};
    if (!ctx.session.wishlist) ctx.session.wishlist = null;

    const userId = ctx.from.id;
    const userName = ctx.from.username;

    // Check if user exists
    let user = await getUserOrCreate(ctx, userId, userName);

    // if (!user) {
    //     try {
    //         user = await addUser(userId, userName);
    //         // console.log('User added:', userId, userName);
    //     } catch (error) {
    //         console.error('Error adding user:', error);
    //         await ctx.reply("An error occurred while adding the user.");
    //         return;
    //     }
    //     // console.log('User added:', userId, userName);
    // }

    const exitKeyboard = new InlineKeyboard().text('Exit conversation', 'exit');

    // Prompt for wishlist name
    while (true) {
        await ctx.reply("Enter wishlist name:", { reply_markup: exitKeyboard });
        let cbName = await conversation.waitFor(["message:text", "callback_query:data"]);
        while (cbName.callbackQuery?.data === "exit") {
            await ctx.reply("Conversation exited.");
            return;
        }
        const name = cbName.message?.text || "";
        let wishlist = await createOrGetWishlist(ctx, user, name);
        if (wishlist) {
            await ctx.reply("Wishlist created. You can now add items to it.", { reply_markup: exitKeyboard });
            break;
        }
    }


    // Prompt for item name
    await ctx.reply("Add first item to your wishlist:", { reply_markup: exitKeyboard });
    let cbItemName = await conversation.waitFor(["message:text", "callback_query:data"]);
    while (cbItemName.callbackQuery?.data === "exit") {
        await ctx.reply("Conversation exited.");
        return;
    }
    const itemName = cbItemName.message?.text || "";

    // Prompt for item description and optional image
    await ctx.reply("Enter item description and optionally upload an image:", { reply_markup: exitKeyboard });
    let cbItemDesc = await conversation.waitFor(["message", "callback_query:data"]);
    while (cbItemDesc.callbackQuery?.data === "exit") {
        await ctx.reply("Conversation exited.");
        return;
    }
    const itemDescription = cbItemDesc.message?.text || "";
    let itemImage = "";
    if (cbItemDesc.message?.photo) {
        const photos = cbItemDesc.message.photo;
        itemImage = photos[photos.length - 1].file_id;
    }

    // Present details for confirmation
    const inlineKeyboard = new InlineKeyboard().text('Confirm', 'confirm')
        .row()
        .text('Exit conversation', 'exit');

    await ctx.reply(
        `Please confirm the details:\n\n📝 **${itemName}**\n${itemDescription}`,
        { 
            parse_mode: 'Markdown',
            reply_markup: inlineKeyboard
        }
    );

    while (true) {
        const confirmation = await conversation.waitFor("callback_query:data");
        const command = confirmation.callbackQuery?.data;
        if (command === 'confirm') {
            const wishlistToAdd = await Wishlist.findOne({ user: user._id, name: name });
            // Add item to wishlist upon confirmation
            const newItem = {
                name: itemName.trim(),
                userId: user._id,
                wishlistId: wishlistToAdd._id,
                description: itemDescription.trim(),
                image: itemImage,
            };
            
            // add item to wishlist
            if (wishlistToAdd) {
                try {
                    await addItemToWishlist(wishlistToAdd._id, newItem);
                    console.log('Added item:', newItem);
                    await ctx.reply(`Item '${itemName}' added to wishlist '${name}'.`);
                    } catch (error) {
                        console.error('Error adding item to wishlist:', error);
                        await ctx.reply("An error occurred while adding the item to the wishlist.");
                    }
                }
            break;
        } 
        if (command === 'exit') {
            await ctx.reply("Conversation exited.");
            return;
        }
    }
};
