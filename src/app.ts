import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import { errorHandler, notFound } from './middlewares/errors';
import { adminRouter } from './modules/admin/admin.router';
import { authRouter } from './modules/auth/auth.router';
import { categoryRouter } from './modules/category/category.router';
import { medicineRouter } from './modules/medicine/medicine.router';
import { orderRouter } from './modules/order/order.router';
import { reviewRouter } from './modules/review/review.router';
import { sellerRouter } from './modules/seller/seller.router';

const app = express();

app.disable('x-powered-by');
app.use(cors({ origin: env.origins, credentials: true }));
app.use(express.json({ limit: '2mb' }));

app.get(['/', '/health'], (_req, res) => {
  res.json({ success: true, message: 'MediStore API is running', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRouter);
app.use('/api/categories', categoryRouter);
app.use('/api/medicines', medicineRouter);
app.use('/api/orders', orderRouter);
app.use('/api/reviews', reviewRouter);
app.use('/api/seller', sellerRouter);
app.use('/api/admin', adminRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
