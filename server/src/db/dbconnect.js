import mongoose from "mongoose";
import { DB_NAME } from "../constant.js";

// Connect to MongoDB using the dbName option so URIs with query params stay valid.
const connectDataBase = async () => {
    if (!process.env.MONGO_URI) {
        throw new Error("MONGO_URI environment variable is not defined.");
    }

    const connection = await mongoose.connect(process.env.MONGO_URI, {
        dbName: DB_NAME,
    });

    console.log(`MongoDB connected: ${connection.connection.host}`);
    return connection;
};

export default connectDataBase;
