// import mongoose from "mongoose";

// import { env } from "./env.js";

// const connectDatabase = async () => {
//   try {
//     mongoose.set(
//       "strictQuery",
//       true
//     );

//     const connection =
//       await mongoose.connect(
//         env.mongoUri,
//         {
//           serverSelectionTimeoutMS: 10000
//         }
//       );

//     console.log(
//       `MongoDB connected: ${connection.connection.host}`
//     );

//     return connection;
//   } catch (error) {
//     console.error(
//       "MongoDB connection failed:",
//       error.message
//     );

//     throw error;
//   }
// };

// const disconnectDatabase =
//   async () => {
//     try {
//       await mongoose.disconnect();

//       console.log(
//         "MongoDB connection closed."
//       );
//     } catch (error) {
//       console.error(
//         "Error closing MongoDB connection:",
//         error.message
//       );
//     }
//   };

// export {
//   connectDatabase,
//   disconnectDatabase
// };


import mongoose from "mongoose";
import { env } from "./env.js";

let connectionPromise = null;

const connectDatabase = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(env.mongoUri, {
        serverSelectionTimeoutMS: 10000,
      })
      .then((connection) => {
        console.log(
          `MongoDB connected: ${connection.connection.host}`
        );
        return connection;
      })
      .catch((error) => {
        connectionPromise = null;
        throw error;
      });
  }

  return connectionPromise;
};

const disconnectDatabase = async () => {
  await mongoose.disconnect();
  connectionPromise = null;
};

export { connectDatabase, disconnectDatabase };