import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

import User from "./models/User.js";
import Wishlist from "./models/Wishlist.js";
import WishlistItem from "./models/WishlistItem.js";

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("MongoDB connected");
    } catch (error) {
        console.error("MongoDB connection error:", error);
        throw error;
    }
}

const checkUser = async (userId) => {
    try {
        const user = await User.findOne({ userId }).exec();
        return user;
    }
    catch (error) {
        console.error("Error checking user:", error);
        throw error;
    }
}

const addUser = async (userId, userName) => {
    try {
        const user = await User.findOne({ userId }).exec();
        if (!user) {
            const newUser = new User({ userId, userName });
            await newUser.save();
            return newUser;
        } else {
            return user;
        }
    }
    catch (error) {
        console.error("Error adding user:", error);
        throw error;
    }
}

const addWishlist = async (userId, name) => {
    try {
        const wishlist = new Wishlist({ user: new mongoose.Types.ObjectId(userId), name, items: [] });
        await wishlist.save();
        console.log('wishlist saved', wishlist);
        return wishlist;
    } catch (error) {
        console.error("Error adding wishlist:", error);
        throw error;
    }
};

const deleteWishlistFromDB = async (wishlistId) => {
    try {
        await Wishlist.findByIdAndDelete(wishlistId);
    } catch (error) {
        console.error("Error adding item:", error);
        throw error;
    }
}

const addItemToWishlist = async (wishlistId, itemDetails) => {
    try {
        const item = new WishlistItem({ ...itemDetails, wishlistId });
        await item.save();
        
        // Update Wishlist to include this new item
        await Wishlist.findByIdAndUpdate(wishlistId, { $push: { items: item._id } });
        
        return item;
    } catch (error) {
        console.error("Error adding item:", error);
        throw error;
    }
};


export { addUser, checkUser, addWishlist, addItemToWishlist, deleteWishlistFromDB };
export default connectDB;