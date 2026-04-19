import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { prisma } from './lib/prisma';

import bookRoutes from "./routes/book.routes";
import transactionRoutes from "./routes/transaction.routes";
import reservationRoutes from "./routes/reservation.routes";
import userRoutes from "./routes/user.routes";
import authRoutes from "./routes/auth.routes";
import adminRoutes from "./routes/admin.routes";
import fineRoutes from "./routes/fine.routes";
import { initAutomation } from "./lib/automation";
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './lib/swagger';

dotenv.config();

const app = express();
initAutomation();

// Swagger Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

const port = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

app.use("/books", bookRoutes);
app.use("/transactions", transactionRoutes);
app.use("/reservations", reservationRoutes);
app.use("/users", userRoutes);
app.use("/auth", authRoutes);
app.use("/admin", adminRoutes);
app.use("/fines", fineRoutes);

app.get('/', (req: Request, res: Response) => {
  res.json({ message: 'Welcome to the Hackathon Backend API' });
});

app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});

process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit();
});
