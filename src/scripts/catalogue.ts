// The demo shop: eight categories, the sellers and what each of them sells.
// Every picture is in the frontend's public/products folder.

export const CATEGORIES = [
  { name: 'Pain Relief', description: 'For headaches, fever, muscle and joint pain.' },
  { name: 'Cold & Flu', description: 'For coughs, blocked noses, sore throats and allergies.' },
  { name: 'Digestive Health', description: 'For heartburn, upset stomachs and lost fluids.' },
  { name: 'Vitamins', description: 'Vitamins and minerals for every day.' },
  { name: 'Antibiotics', description: 'For bacterial infections. Only with a prescription.' },
  { name: 'Heart Health', description: 'For blood pressure, cholesterol and the heart.' },
  { name: 'Diabetes Care', description: 'For measuring and treating blood sugar.' },
  { name: 'Skin Care', description: 'Creams and lotions for dry, sore and damaged skin.' },
];

export const SELLERS = [
  { email: 'pharma.one@email.com', name: 'Pharma One' },
  { email: 'medplus.store@email.com', name: 'MedPlus Store' },
  { email: 'apollo.pharmacy@email.com', name: 'Apollo Pharmacy' },
  { email: 'wellness.mart@email.com', name: 'Wellness Mart' },
  { email: 'health.hub@email.com', name: 'Health Hub' },
];

export const CUSTOMERS = [
  { email: 'john.customer@email.com', name: 'John Smith' },
  { email: 'sarah.jones@email.com', name: 'Sarah Jones' },
  { email: 'mike.wilson@email.com', name: 'Mike Wilson' },
  { email: 'emma.davis@email.com', name: 'Emma Davis' },
  { email: 'alex.brown@email.com', name: 'Alex Brown' },
];

type Product = [slug: string, name: string, category: string, seller: number, price: number, stock: number, description: string];

export const PRODUCTS: Product[] = [
  ['paracetamol-500', 'Paracetamol 500 mg', 'Pain Relief', 0, 4.5, 120, 'Tablets for headaches, toothache, period pain and fever. 20 film-coated tablets in two blisters. Adults take one or two tablets up to four times a day, never more than eight in 24 hours.'],
  ['ibuprofen-400', 'Ibuprofen 400 mg', 'Pain Relief', 1, 6.9, 90, 'Anti-inflammatory tablets for muscle, joint and back pain. 24 coated tablets. Take with food or milk, and not together with other anti-inflammatory medicines.'],
  ['aspirin-75', 'Aspirin 75 mg', 'Heart Health', 2, 3.8, 140, 'Low-dose, stomach-friendly aspirin that keeps blood flowing freely. 56 gastro-resistant tablets. Start only on the advice of a doctor.'],
  ['amoxicillin-500', 'Amoxicillin 500 mg', 'Antibiotics', 0, 11.5, 60, 'Broad-spectrum antibiotic against bacterial infections. 21 capsules. Prescription required. Finish the whole course, even when you feel better.'],
  ['azithromycin-500', 'Azithromycin 500 mg', 'Antibiotics', 3, 13.9, 45, 'Three-day antibiotic course for infections of the throat, chest and skin. 3 film-coated tablets. Prescription required.'],
  ['cetirizine-10', 'Cetirizine 10 mg', 'Cold & Flu', 1, 5.2, 110, 'One tablet a day against hay fever, itching and allergic colds. 30 film-coated tablets. Makes most people no more tired than usual.'],
  ['cough-syrup', 'Cough Syrup 100 ml', 'Cold & Flu', 4, 7.4, 75, 'Honey and thyme syrup that calms dry and chesty coughs. 100 ml bottle with a measuring cup. For adults and children from six years.'],
  ['nasal-spray', 'Nasal Spray 10 ml', 'Cold & Flu', 2, 6.3, 85, 'Clears a blocked nose within minutes and lasts through the night. 10 ml pump bottle. Use for no longer than seven days.'],
  ['omeprazole-20', 'Omeprazole 20 mg', 'Digestive Health', 3, 8.6, 70, 'Lasting relief from heartburn and acid reflux. 28 gastro-resistant capsules. Take one in the morning before breakfast.'],
  ['famotidine-20', 'Famotidine 20 mg', 'Digestive Health', 0, 7.2, 65, 'Lowers stomach acid for up to twelve hours. 30 film-coated tablets. Helpful before a late or heavy meal.'],
  ['rehydration-salts', 'Oral Rehydration Salts', 'Digestive Health', 4, 4.9, 130, 'Replaces water and salts after diarrhoea, fever or heat. 10 sachets, each for 200 ml of drinking water. Orange taste.'],
  ['vitamin-c', 'Vitamin C 1000 mg', 'Vitamins', 2, 5.6, 150, 'Orange-flavoured effervescent tablets for the immune system. Tube of 20. Dissolve one in a glass of water each day.'],
  ['vitamin-d3', 'Vitamin D3 2000 IU', 'Vitamins', 1, 9.8, 100, 'Supports bones, teeth and muscles, most of all in the darker months. 90 softgels, one a day with a meal.'],
  ['multivitamin', 'Multivitamin Complete', 'Vitamins', 3, 12.5, 95, 'Thirteen vitamins and ten minerals in one daily tablet. Bottle of 60. Free from sugar, gluten and lactose.'],
  ['omega-3', 'Omega-3 Fish Oil', 'Vitamins', 4, 14.2, 80, 'Purified fish oil with EPA and DHA for heart and brain. 60 softgels, one or two a day with a meal.'],
  ['amlodipine-5', 'Amlodipine 5 mg', 'Heart Health', 1, 8.1, 70, 'Relaxes the blood vessels and lowers high blood pressure. 28 tablets, one each morning. Prescription required.'],
  ['atorvastatin-20', 'Atorvastatin 20 mg', 'Heart Health', 2, 10.4, 60, 'Lowers cholesterol and protects the heart. 28 film-coated tablets, one each evening. Prescription required.'],
  ['metformin-500', 'Metformin 500 mg', 'Diabetes Care', 0, 6.8, 90, 'First-choice tablets for type 2 diabetes. 56 film-coated tablets, taken with meals. Prescription required.'],
  ['glucose-strips', 'Blood Glucose Test Strips', 'Diabetes Care', 3, 18.9, 55, '50 strips for a reading in five seconds from a tiny drop of blood. Works with common meters that need no coding.'],
  ['antiseptic-cream', 'Antiseptic Cream 30 g', 'Skin Care', 4, 5.4, 100, 'Cleans and protects cuts, grazes and small burns. 30 g tube. Put a thin layer on clean skin up to three times a day.'],
  ['hydrocortisone-cream', 'Hydrocortisone Cream 1%', 'Skin Care', 1, 6.7, 65, 'Calms itching, eczema and insect bites. 15 g tube. Use thinly, for no longer than a week, and not on the face.'],
  ['moisturising-lotion', 'Moisturising Lotion 250 ml', 'Skin Care', 2, 9.3, 85, 'Daily care for dry and sensitive skin with glycerin and urea. 250 ml pump bottle. Without perfume.'],
  ['eye-drops', 'Lubricating Eye Drops 10 ml', 'Skin Care', 3, 7.9, 70, 'Comfort for dry, tired eyes after a long day at a screen. 10 ml bottle. Suitable for contact lenses.'],
  ['sunscreen-50', 'Sunscreen SPF 50', 'Skin Care', 0, 15.6, 60, 'Very high protection against UVA and UVB rays. 100 ml, light and water-resistant. Put on again every two hours.'],
];
