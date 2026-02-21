import mongoose from "mongoose";

const connectDB = async () => {
    try {
        const connectionInstance = await mongoose.connect(
            `${process.env.MONGO_URL}/${process.env.DB_NAME}`
        );

        console.log(`\n MongoDB connected at host: ${connectionInstance.connection.host}`);
    } catch (error) {
        console.log("Mongodb Connection Failed ", error);
        process.exit(1); // close
    }
};

export default connectDB;
