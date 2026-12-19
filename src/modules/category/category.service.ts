import { HttpError } from '../../lib/http';
import { prisma } from '../../lib/prisma';
import type { CreateCategoryInput, UpdateCategoryInput } from './category.schema';

const withCount = { _count: { select: { medicines: { where: { status: 'ACTIVE' as const } } } } };

export const listCategories = () => prisma.category.findMany({ orderBy: { name: 'asc' }, include: withCount });

export async function getCategory(id: string) {
  const category = await prisma.category.findUnique({
    where: { id },
    include: {
      medicines: {
        where: { status: 'ACTIVE' },
        orderBy: { name: 'asc' },
        include: { seller: { select: { id: true, name: true } } },
      },
    },
  });
  if (!category) throw new HttpError(404, 'This category does not exist.');
  return category;
}

export const createCategory = (data: CreateCategoryInput) => prisma.category.create({ data, include: withCount });

export const updateCategory = (id: string, data: UpdateCategoryInput) =>
  prisma.category.update({ where: { id }, data, include: withCount });

export async function deleteCategory(id: string) {
  const medicines = await prisma.medicine.count({ where: { categoryId: id } });
  if (medicines) throw new HttpError(409, `Move the ${medicines} medicines of this category first.`);
  await prisma.category.delete({ where: { id } });
}
