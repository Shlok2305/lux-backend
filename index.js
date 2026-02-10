import expressEnv from "./utils/loadEnvironmaneVariables.js";
import express from 'express';
import cors from 'cors'; // Import the cors package


import authRoutes from './routes/auth.route.js';
import dataRoutes from "./routes/fetch.route.js";
import userRoutes from "./routes/user.route.js";
import razorpayRoutes from "./routes/razorpay.route.js"


const app = express();

// Enable CORS
app.use(cors({
  origin: ['http://localhost:5173', 'https://www.suyash.cc', 'https://www.luxpackers.com'],
  credentials: true
}));

// Allows us to accept JSON data in the body of the request
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Hello Worlasde1s2!');
});

app.get('/a', (req, res) => {
  res.send('Hello a!');
});


app.use("/v1/auth", authRoutes);
app.use("/v1/fetch", dataRoutes);
app.use("/v1/user", userRoutes);
app.use("/v1/payment", razorpayRoutes);

app.listen(3000, () => {
  console.log('Server is running on port 3000');
});

// export default app;