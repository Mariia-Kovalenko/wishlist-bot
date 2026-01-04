import { checkUser, addUser, addWishlist } from "./db.js";
import Wishlist from "./models/Wishlist.js";


// Helper functions for user and wishlist handling
export const getUserOrCreate = async (ctx, userId, userName) => {
    try {
        let user = await checkUser(userId);
        if (!user) {
            user = await addUser(userId, userName);
        }
        return user;
    } catch (error) {
        console.error('Error managing user:', error);
        await ctx.reply("Error handling user.");
        return null;
    }
}

export const createOrGetWishlist = async (ctx, user, name) => {
    try {
        let wishlist = await Wishlist.findOne({ user: user._id, name: name });
        if (!wishlist) {
            wishlist = await addWishlist(user._id, name);
            ctx.session.wishlist = wishlist;
            return wishlist;
        } else {
            await ctx.reply(`Wishlist with name '${name}' already exists. Try a different name.`);
            return null;
        }
    } catch (error) {
        console.error('Error managing wishlist:', error);
        await ctx.reply("Error handling wishlist.");
        return null;
    }
}