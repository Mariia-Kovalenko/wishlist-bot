import mongoose from "mongoose";

const wishlistSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    items: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "WishlistItem",
        },
    ],
});

const Wishlist = mongoose.model("Wishlist", wishlistSchema);
export default Wishlist;