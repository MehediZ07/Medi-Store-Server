import { Router } from 'express';
import { ok, okPage, route } from '../../lib/http';
import * as medicines from './medicine.service';

export const medicineRouter = Router();

medicineRouter.get('/', route(async (req, res) => {
  okPage(res, 'Medicines', await medicines.listMedicines(medicines.readMedicineQuery(req.query)));
}));

medicineRouter.get('/:id', route(async (req, res) => {
  ok(res, 'One medicine', await medicines.getMedicine(req.params.id));
}));
