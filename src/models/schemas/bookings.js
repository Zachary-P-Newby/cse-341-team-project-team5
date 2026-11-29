import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    id: {
        type: String,
        required: true,
        unique: true,
    },
    createdAt: {
        type: String,
        required: true
    },
    passengers: [
        {
            firstName: {
                type: String,
                required: true,
                trim: true
            },
            lastName: {
                type: String,
                required: true,
                trim: true
            },
            email: {
                type: String,
                required: true
            },
            phone: {
                type: String,
                required: true
            }
        }
    ]

});


const booking = mongoose.model("Booking", bookingSchema);

export default booking;