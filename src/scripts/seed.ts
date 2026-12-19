// Fills a shop with the demo catalogue and demo accounts. Nothing is ever
// deleted: what exists is brought up to date, what is missing is added.
//
//   npm run seed            categories, demo accounts and medicines
//   npm run seed -- orders  also a month of demo orders and reviews, when the shop has none
import type { OrderStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { SHIPPING_FEE } from '../config/shop';
import { prisma } from '../lib/prisma';
import { combine } from '../modules/order/order.status';
import { CATEGORIES, CUSTOMERS, PRODUCTS, SELLERS } from './catalogue';

// These passwords are public: they are printed on the demo's sign-in page.
const DEMO = { CUSTOMER: 'customer123', SELLER: 'seller123', ADMIN: 'admin123' };

async function person(role: keyof typeof DEMO, email: string, name: string) {
  const found = await prisma.user.findUnique({ where: { email } });
  if (found) return found;
  const id = randomUUID();
  const password = await bcrypt.hash(DEMO[role], 10);
  return prisma.user.create({
    data: { id, email, name, role, accounts: { create: { accountId: id, providerId: 'credential', password } } },
  });
}

async function seedShop() {
  const categories = new Map<string, string>();
  for (const { name, description } of CATEGORIES) {
    const { id } = await prisma.category.upsert({ where: { name }, update: { description }, create: { name, description } });
    categories.set(name, id);
  }
  await person('ADMIN', 'admin@medistore.com', 'MediStore Admin');
  const customers = [];
  for (const { email, name } of CUSTOMERS) customers.push(await person('CUSTOMER', email, name));
  const sellers = [];
  for (const { email, name } of SELLERS) sellers.push(await person('SELLER', email, name));

  const medicines = [];
  for (const [slug, name, category, seller, price, stock, description] of PRODUCTS) {
    const data = { name, description, price, image: `/products/${slug}.webp`, categoryId: categories.get(category)!, status: 'ACTIVE' as const };
    const found = await prisma.medicine.findFirst({ where: { name }, select: { id: true } });
    medicines.push(found
      ? await prisma.medicine.update({ where: { id: found.id }, data })
      : await prisma.medicine.create({ data: { ...data, stock, sellerId: sellers[seller].id } }));
  }
  console.log(`${categories.size} categories, ${sellers.length} sellers, ${customers.length} customers, ${medicines.length} medicines`);
  return { customers, medicines };
}

const ADDRESSES = [
  { address: '24 Garden Street', city: 'New York', zipCode: '10001', phone: '+1 555 0123' },
  { address: '8 Oak Avenue', city: 'Los Angeles', zipCode: '90012', phone: '+1 555 0145' },
  { address: '112 Lake Road', city: 'Chicago', zipCode: '60601', phone: '+1 555 0167' },
  { address: '5 Harbour Lane', city: 'Miami', zipCode: '33101', phone: '+1 555 0189' },
  { address: '47 Hill Street', city: 'Seattle', zipCode: '98101', phone: '+1 555 0112' },
];
const COMMENTS = [
  'Arrived well packed and earlier than expected.',
  'Exactly what was described, with a long expiry date.',
  'Works for me. The leaflet is clear and complete.',
  'Good price and quick delivery.',
];

/** A believable month, the same every time: no random numbers. */
async function seedOrders({ customers, medicines }: Awaited<ReturnType<typeof seedShop>>) {
  if (await prisma.order.count()) return console.log('The shop already has orders; none were added.');
  const reviewed = new Set<string>();
  for (let index = 0; index < 34; index++) {
    const customer = customers[(index * 3 + 1) % customers.length];
    const daysAgo = 29 - Math.floor(index * 0.88);
    const createdAt = new Date(Date.now() - daysAgo * 86_400_000 - ((index * 37) % 600) * 60_000);
    const lines = [0, 1, 2].slice(0, 1 + (index % 3)).map((step) => ({
      medicine: medicines[(index * 5 + step * 7) % medicines.length], quantity: 1 + ((index + step) % 3),
    }));
    const statusFor = (step: number): OrderStatus =>
      index % 11 === 5 ? 'CANCELLED' : daysAgo > 6 ? 'DELIVERED' : daysAgo > 3 ? 'SHIPPED' : daysAgo > 1 || step ? 'PROCESSING' : 'PLACED';
    const address = { fullName: customer.name, ...ADDRESSES[customers.indexOf(customer)] };
    const sellers = [...new Set(lines.map((line) => line.medicine.sellerId))];
    const statuses = sellers.map((_, step) => statusFor(step));
    const worth = (list: typeof lines) => Math.round(list.reduce((sum, line) => sum + line.medicine.price * line.quantity, 0) * 100) / 100;

    const order = await prisma.order.create({
      data: { customerId: customer.id, ...address, createdAt, totalAmount: worth(lines) + SHIPPING_FEE, status: combine(statuses) },
    });
    for (const [step, sellerId] of sellers.entries()) {
      const own = lines.filter((line) => line.medicine.sellerId === sellerId);
      await prisma.order.create({
        data: {
          customerId: customer.id, sellerId, parentOrderId: order.id, ...address, createdAt, totalAmount: worth(own), status: statuses[step],
          orderItems: { create: own.map(({ medicine, quantity }) => ({ medicineId: medicine.id, quantity, price: medicine.price })) },
        },
      });
      if (statuses[step] !== 'DELIVERED') continue;
      for (const { medicine } of own) {
        const key = customer.id + medicine.id;
        if (reviewed.has(key) || (index + step) % 2) continue;
        reviewed.add(key);
        await prisma.review.create({
          data: { customerId: customer.id, medicineId: medicine.id, rating: index % 4 === 3 ? 4 : 5, comment: COMMENTS[index % COMMENTS.length], createdAt: new Date(createdAt.getTime() + 4 * 86_400_000) },
        });
      }
    }
  }
  console.log(`${await prisma.order.count({ where: { parentOrderId: null } })} orders, ${await prisma.review.count()} reviews`);
}

seedShop()
  .then((shop) => (process.argv.includes('orders') ? seedOrders(shop) : undefined))
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
