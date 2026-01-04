import mongoose from "mongoose";

const wishlistItemSchema = new mongoose.Schema({
    wishlistId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Wishlist',
        required: true,
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    name: {
        type: String,
        required: true,
    },
    description: {
        type: String,
        required: true,
    },
    photo: {
        type: String,
        default: 'default-photo-url', // Default photo
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
});

const WishlistItem = mongoose.model('WishlistItem', wishlistItemSchema);

export default WishlistItem;