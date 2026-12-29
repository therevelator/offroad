/**
 * Mașina aleasă în Offroad: lista de modele, cotele și culorile. Desenul e în carArt.ts. Fără importuri la rulare:
 * se verifică în Node (tools/offroad/check_car.mts).
 *
 * Cotele (lungime, lățime, înălțime, ampatament, roți) sunt rotunjite, bune doar pentru desen: nu se arată nicăieri
 * și nu se calculează nimic din ele.
 */

export type Shape = 'box' | 'suv' | 'hatch' | 'pickup' | 'saloon' | 'van'
/** stopurile: v = înalte, h = late, r = rotunde, low = mici, în bară */
type Lamps = 'v' | 'h' | 'r' | 'low'

export interface Car {
  id: string
  /** marca; '' = formă generală, cu nume tradus */
  make: string
  name: string
  shape: Shape
  /** lungime (cu roata de rezervă), lățime fără oglinzi, înălțime, ampatament, consola din față, diametrul roții; mm */
  l: number
  w: number
  h: number
  wb: number
  fo: number
  tyre: number
  /** uși laterale pe o parte */
  doors: 1 | 2
  lamps: Lamps
  spare?: boolean
  rails?: boolean
}

type Row = [id: string, make: string, name: string, shape: Shape, l: number, w: number, h: number, wb: number, fo: number, tyre: number, doors: 1 | 2, lamps: Lamps, extra?: 's' | 'r' | 'sr']

const ROWS: Row[] = [
  ['aro-244', 'ARO', '244', 'box', 4030, 1780, 1880, 2350, 720, 740, 2, 'v'],
  ['audi-a3', 'Audi', 'A3', 'hatch', 4340, 1815, 1430, 2635, 870, 640, 2, 'h'],
  ['audi-a4', 'Audi', 'A4', 'saloon', 4750, 1845, 1430, 2820, 880, 650, 2, 'h'],
  ['audi-a4-avant', 'Audi', 'A4 Avant', 'hatch', 4750, 1845, 1460, 2820, 880, 650, 2, 'h', 'r'],
  ['audi-a6', 'Audi', 'A6', 'saloon', 4940, 1885, 1460, 2925, 920, 670, 2, 'h'],
  ['audi-q3', 'Audi', 'Q3', 'suv', 4480, 1850, 1620, 2680, 900, 700, 2, 'h', 'r'],
  ['audi-q5', 'Audi', 'Q5', 'suv', 4680, 1895, 1660, 2820, 890, 740, 2, 'h', 'r'],
  ['audi-q7', 'Audi', 'Q7', 'suv', 5060, 1970, 1740, 2995, 930, 770, 2, 'h', 'r'],
  ['bmw-1', 'BMW', '1', 'hatch', 4325, 1770, 1430, 2690, 770, 640, 2, 'h'],
  ['bmw-3', 'BMW', '3', 'saloon', 4640, 1815, 1440, 2810, 790, 650, 2, 'h'],
  ['bmw-3-touring', 'BMW', '3 Touring', 'hatch', 4640, 1815, 1450, 2810, 790, 650, 2, 'h', 'r'],
  ['bmw-5', 'BMW', '5', 'saloon', 4930, 1865, 1475, 2975, 850, 670, 2, 'h'],
  ['bmw-x1', 'BMW', 'X1', 'suv', 4450, 1825, 1600, 2670, 850, 700, 2, 'h', 'r'],
  ['bmw-x3', 'BMW', 'X3', 'suv', 4650, 1880, 1670, 2810, 830, 720, 2, 'h', 'r'],
  ['bmw-x5', 'BMW', 'X5', 'suv', 4890, 1940, 1760, 2930, 880, 760, 2, 'h', 'r'],
  ['chevrolet-captiva', 'Chevrolet', 'Captiva', 'suv', 4640, 1850, 1720, 2707, 910, 730, 2, 'v', 'r'],
  ['chevrolet-cruze', 'Chevrolet', 'Cruze', 'saloon', 4600, 1790, 1475, 2685, 910, 650, 2, 'h'],
  ['citroen-berlingo', 'Citroën', 'Berlingo', 'van', 4400, 1850, 1850, 2785, 890, 650, 2, 'v'],
  ['citroen-c3', 'Citroën', 'C3', 'hatch', 4000, 1750, 1475, 2540, 830, 630, 2, 'h'],
  ['citroen-c4', 'Citroën', 'C4', 'hatch', 4330, 1790, 1490, 2610, 930, 640, 2, 'h'],
  ['citroen-c5-aircross', 'Citroën', 'C5 Aircross', 'suv', 4500, 1840, 1670, 2730, 910, 710, 2, 'h', 'r'],
  ['dacia-1310', 'Dacia', '1310', 'saloon', 4350, 1636, 1435, 2441, 800, 590, 2, 'h'],
  ['dacia-bigster', 'Dacia', 'Bigster', 'suv', 4570, 1810, 1710, 2700, 870, 720, 2, 'h', 'r'],
  ['dacia-dokker', 'Dacia', 'Dokker', 'van', 4365, 1750, 1815, 2810, 820, 620, 2, 'v'],
  ['dacia-duster-1', 'Dacia', 'Duster (2010–2017)', 'suv', 4315, 1820, 1690, 2670, 820, 690, 2, 'v', 'r'],
  ['dacia-duster-2', 'Dacia', 'Duster (2018–2023)', 'suv', 4340, 1800, 1690, 2670, 840, 700, 2, 'v', 'r'],
  ['dacia-duster-3', 'Dacia', 'Duster (2024+)', 'suv', 4340, 1810, 1660, 2660, 850, 710, 2, 'h', 'r'],
  ['dacia-jogger', 'Dacia', 'Jogger', 'hatch', 4550, 1785, 1670, 2900, 840, 640, 2, 'v', 'r'],
  ['dacia-lodgy', 'Dacia', 'Lodgy', 'hatch', 4500, 1750, 1680, 2810, 820, 630, 2, 'v', 'r'],
  ['dacia-logan-2004-2012', 'Dacia', 'Logan (2004–2012)', 'saloon', 4290, 1740, 1530, 2630, 760, 610, 2, 'v'],
  ['dacia-logan-2013', 'Dacia', 'Logan (2013+)', 'saloon', 4360, 1740, 1520, 2635, 820, 620, 2, 'v'],
  ['dacia-logan-mcv', 'Dacia', 'Logan MCV', 'hatch', 4490, 1735, 1550, 2635, 820, 620, 2, 'v', 'r'],
  ['dacia-sandero', 'Dacia', 'Sandero', 'hatch', 4070, 1735, 1520, 2590, 820, 620, 2, 'v'],
  ['dacia-sandero-stepway', 'Dacia', 'Sandero Stepway', 'hatch', 4090, 1775, 1560, 2600, 830, 640, 2, 'v', 'r'],
  ['dacia-spring', 'Dacia', 'Spring', 'hatch', 3730, 1580, 1520, 2420, 710, 570, 2, 'h', 'r'],
  ['fiat-500', 'Fiat', '500', 'hatch', 3570, 1630, 1490, 2300, 730, 580, 1, 'v'],
  ['fiat-doblo', 'Fiat', 'Doblo', 'van', 4400, 1830, 1850, 2755, 900, 630, 2, 'v'],
  ['fiat-panda-4x4', 'Fiat', 'Panda 4x4', 'hatch', 3690, 1670, 1600, 2300, 760, 610, 2, 'v', 'r'],
  ['fiat-punto', 'Fiat', 'Punto', 'hatch', 4060, 1690, 1490, 2510, 870, 610, 2, 'v'],
  ['fiat-tipo', 'Fiat', 'Tipo', 'saloon', 4530, 1790, 1500, 2640, 900, 630, 2, 'h'],
  ['ford-ecosport', 'Ford', 'EcoSport', 'suv', 4100, 1765, 1650, 2520, 850, 670, 2, 'h', 'r'],
  ['ford-fiesta', 'Ford', 'Fiesta', 'hatch', 4000, 1735, 1480, 2490, 830, 610, 2, 'v'],
  ['ford-focus', 'Ford', 'Focus', 'hatch', 4370, 1820, 1470, 2680, 880, 640, 2, 'h'],
  ['ford-focus-break', 'Ford', 'Focus Break', 'hatch', 4600, 1820, 1490, 2680, 880, 640, 2, 'v', 'r'],
  ['ford-kuga', 'Ford', 'Kuga', 'suv', 4530, 1840, 1690, 2690, 880, 700, 2, 'h', 'r'],
  ['ford-mondeo', 'Ford', 'Mondeo', 'saloon', 4870, 1850, 1480, 2850, 950, 660, 2, 'h'],
  ['ford-puma', 'Ford', 'Puma', 'suv', 4190, 1805, 1540, 2590, 860, 660, 2, 'h', 'r'],
  ['ford-ranger', 'Ford', 'Ranger', 'pickup', 5360, 1860, 1820, 3220, 910, 780, 2, 'v'],
  ['ford-transit-custom', 'Ford', 'Transit Custom', 'van', 4970, 1985, 1980, 2930, 1020, 680, 2, 'v'],
  ['honda-civic', 'Honda', 'Civic', 'hatch', 4370, 1790, 1450, 2650, 880, 640, 2, 'h'],
  ['honda-crv', 'Honda', 'CR-V', 'suv', 4570, 1820, 1680, 2630, 900, 700, 2, 'v'],
  ['honda-hr-v', 'Honda', 'HR-V', 'suv', 4330, 1790, 1590, 2610, 870, 670, 2, 'h', 'r'],
  ['hyundai-i20', 'Hyundai', 'i20', 'hatch', 4040, 1750, 1450, 2580, 810, 620, 2, 'h'],
  ['hyundai-i30', 'Hyundai', 'i30', 'hatch', 4340, 1795, 1455, 2650, 890, 640, 2, 'h'],
  ['hyundai-kona', 'Hyundai', 'Kona', 'suv', 4200, 1800, 1560, 2600, 850, 670, 2, 'h', 'r'],
  ['hyundai-santa-fe', 'Hyundai', 'Santa Fe', 'suv', 4700, 1880, 1680, 2700, 930, 730, 2, 'h', 'r'],
  ['hyundai-tucson', 'Hyundai', 'Tucson', 'suv', 4480, 1850, 1650, 2670, 900, 710, 2, 'h', 'r'],
  ['isuzu-d-max', 'Isuzu', 'D-Max', 'pickup', 5290, 1860, 1790, 3110, 910, 770, 2, 'v'],
  ['jeep-cherokee-xj', 'Jeep', 'Cherokee XJ', 'box', 4240, 1720, 1620, 2580, 700, 710, 2, 'v', 'r'],
  ['jeep-compass', 'Jeep', 'Compass', 'suv', 4400, 1820, 1640, 2636, 890, 700, 2, 'h', 'r'],
  ['jeep-grand-cherokee', 'Jeep', 'Grand Cherokee', 'suv', 4820, 1940, 1760, 2920, 870, 760, 2, 'h', 'r'],
  ['jeep-renegade', 'Jeep', 'Renegade', 'box', 4240, 1800, 1690, 2570, 830, 690, 2, 'v', 'r'],
  ['jeep-wrangler-2', 'Jeep', 'Wrangler', 'box', 4240, 1875, 1840, 2460, 700, 810, 1, 'v', 's'],
  ['jeep-wrangler-4', 'Jeep', 'Wrangler Unlimited', 'box', 4785, 1875, 1840, 3010, 700, 810, 2, 'v', 's'],
  ['kia-ceed', 'Kia', 'Ceed', 'hatch', 4310, 1800, 1450, 2650, 880, 640, 2, 'h'],
  ['kia-picanto', 'Kia', 'Picanto', 'hatch', 3595, 1595, 1485, 2400, 690, 570, 2, 'v'],
  ['kia-sorento', 'Kia', 'Sorento', 'suv', 4780, 1890, 1690, 2780, 940, 730, 2, 'v', 'r'],
  ['kia-sportage', 'Kia', 'Sportage', 'suv', 4480, 1860, 1640, 2670, 910, 710, 2, 'h', 'r'],
  ['kia-stonic', 'Kia', 'Stonic', 'suv', 4140, 1760, 1500, 2580, 830, 640, 2, 'v', 'r'],
  ['lada-1200', 'Lada', '1200', 'saloon', 4070, 1610, 1440, 2424, 680, 590, 2, 'v'],
  ['lada-niva', 'Lada', 'Niva', 'box', 3740, 1680, 1640, 2200, 720, 690, 1, 'v'],
  ['lr-defender-110', 'Land Rover', 'Defender 110', 'box', 4600, 1790, 2020, 2794, 640, 780, 2, 'r', 's'],
  ['lr-defender-new', 'Land Rover', 'Defender (2020+)', 'box', 5018, 2000, 1970, 3020, 850, 820, 2, 'v', 's'],
  ['lr-defender-90', 'Land Rover', 'Defender 90', 'box', 3880, 1790, 1960, 2360, 640, 780, 1, 'r', 's'],
  ['lr-discovery', 'Land Rover', 'Discovery', 'box', 4830, 1915, 1890, 2885, 840, 780, 2, 'v', 'r'],
  ['lr-freelander', 'Land Rover', 'Freelander', 'suv', 4500, 1910, 1740, 2660, 890, 730, 2, 'v', 'r'],
  ['lr-range-rover', 'Land Rover', 'Range Rover', 'suv', 4990, 1980, 1840, 2920, 870, 800, 2, 'v'],
  ['lr-range-rover-evoque', 'Land Rover', 'Range Rover Evoque', 'suv', 4370, 1900, 1650, 2670, 880, 740, 2, 'h'],
  ['lr-range-rover-sport', 'Land Rover', 'Range Rover Sport', 'suv', 4850, 1980, 1780, 2920, 850, 790, 2, 'h'],
  ['lexus-nx', 'Lexus', 'NX', 'suv', 4650, 1850, 1650, 2675, 1000, 720, 2, 'h', 'r'],
  ['lexus-rx', 'Lexus', 'RX', 'suv', 4890, 1895, 1690, 2790, 1020, 740, 2, 'h', 'r'],
  ['mazda-3', 'Mazda', '3', 'hatch', 4460, 1795, 1450, 2715, 900, 640, 2, 'h'],
  ['mazda-6', 'Mazda', '6', 'saloon', 4870, 1840, 1450, 2830, 960, 670, 2, 'h'],
  ['mazda-cx-30', 'Mazda', 'CX-30', 'suv', 4395, 1795, 1540, 2655, 900, 680, 2, 'h', 'r'],
  ['mazda-cx-5', 'Mazda', 'CX-5', 'suv', 4560, 1840, 1680, 2700, 920, 720, 2, 'h', 'r'],
  ['mercedes-a', 'Mercedes', 'A', 'hatch', 4420, 1795, 1440, 2730, 860, 650, 2, 'h'],
  ['mercedes-c', 'Mercedes', 'C', 'saloon', 4690, 1810, 1445, 2840, 800, 660, 2, 'h'],
  ['mercedes-e', 'Mercedes', 'E', 'saloon', 4920, 1850, 1470, 2940, 840, 670, 2, 'h'],
  ['mercedes-g', 'Mercedes', 'G', 'box', 4680, 1860, 1950, 2850, 740, 780, 2, 'low', 's'],
  ['mercedes-glc', 'Mercedes', 'GLC', 'suv', 4660, 1890, 1640, 2875, 830, 740, 2, 'h', 'r'],
  ['mercedes-gle-ml', 'Mercedes', 'GLE / ML', 'suv', 4860, 1940, 1780, 2940, 860, 770, 2, 'h', 'r'],
  ['mercedes-vito', 'Mercedes', 'Vito', 'van', 5140, 1930, 1910, 3200, 900, 680, 2, 'v'],
  ['mini-countryman', 'Mini', 'Countryman', 'suv', 4300, 1820, 1560, 2670, 830, 670, 2, 'v', 'r'],
  ['mitsubishi-asx', 'Mitsubishi', 'ASX', 'suv', 4360, 1810, 1630, 2670, 900, 690, 2, 'h', 'r'],
  ['mitsubishi-l200', 'Mitsubishi', 'L200', 'pickup', 5290, 1810, 1780, 3000, 840, 750, 2, 'v'],
  ['mitsubishi-outlander', 'Mitsubishi', 'Outlander', 'suv', 4690, 1800, 1680, 2670, 960, 710, 2, 'h', 'r'],
  ['mitsubishi-pajero', 'Mitsubishi', 'Pajero', 'box', 4900, 1875, 1870, 2780, 770, 780, 2, 'v', 'sr'],
  ['nissan-juke', 'Nissan', 'Juke', 'suv', 4210, 1800, 1590, 2640, 830, 670, 2, 'h'],
  ['nissan-micra', 'Nissan', 'Micra', 'hatch', 3990, 1740, 1455, 2525, 830, 620, 2, 'h'],
  ['nissan-navara', 'Nissan', 'Navara', 'pickup', 5330, 1850, 1800, 3150, 900, 770, 2, 'v'],
  ['nissan-patrol', 'Nissan', 'Patrol', 'box', 5050, 1930, 1860, 2970, 800, 790, 2, 'v', 'sr'],
  ['nissan-qashqai', 'Nissan', 'Qashqai', 'suv', 4390, 1810, 1590, 2650, 900, 690, 2, 'h', 'r'],
  ['nissan-terrano', 'Nissan', 'Terrano', 'box', 4665, 1755, 1830, 2650, 830, 740, 2, 'v', 'sr'],
  ['nissan-xtrail', 'Nissan', 'X-Trail', 'suv', 4640, 1820, 1710, 2700, 930, 710, 2, 'h', 'r'],
  ['opel-antara', 'Opel', 'Antara', 'suv', 4570, 1850, 1710, 2707, 890, 730, 2, 'h', 'r'],
  ['opel-astra', 'Opel', 'Astra', 'hatch', 4400, 1810, 1490, 2680, 930, 650, 2, 'h'],
  ['opel-astra-sports-tourer', 'Opel', 'Astra Sports Tourer', 'hatch', 4700, 1810, 1510, 2680, 930, 650, 2, 'h', 'r'],
  ['opel-corsa', 'Opel', 'Corsa', 'hatch', 4030, 1740, 1470, 2520, 840, 620, 2, 'v'],
  ['opel-frontera', 'Opel', 'Frontera', 'box', 4660, 1780, 1740, 2700, 800, 740, 2, 'v', 's'],
  ['opel-insignia', 'Opel', 'Insignia', 'saloon', 4840, 1860, 1480, 2740, 1000, 670, 2, 'h'],
  ['opel-mokka', 'Opel', 'Mokka', 'suv', 4280, 1780, 1650, 2555, 890, 680, 2, 'h', 'r'],
  ['opel-vivaro', 'Opel', 'Vivaro', 'van', 4960, 1920, 1900, 3275, 900, 670, 2, 'v'],
  ['peugeot-2008', 'Peugeot', '2008', 'suv', 4300, 1770, 1550, 2605, 850, 670, 2, 'h', 'r'],
  ['peugeot-208', 'Peugeot', '208', 'hatch', 4050, 1745, 1430, 2540, 830, 620, 2, 'h'],
  ['peugeot-3008', 'Peugeot', '3008', 'suv', 4450, 1840, 1620, 2675, 910, 710, 2, 'h', 'r'],
  ['peugeot-307-308', 'Peugeot', '307 / 308', 'hatch', 4270, 1800, 1470, 2610, 880, 640, 2, 'h'],
  ['peugeot-5008', 'Peugeot', '5008', 'suv', 4640, 1840, 1650, 2840, 910, 710, 2, 'h', 'r'],
  ['peugeot-partner', 'Peugeot', 'Partner', 'van', 4400, 1850, 1850, 2785, 890, 650, 2, 'v'],
  ['porsche-cayenne', 'Porsche', 'Cayenne', 'suv', 4850, 1940, 1700, 2895, 900, 770, 2, 'h', 'r'],
  ['porsche-macan', 'Porsche', 'Macan', 'suv', 4690, 1925, 1620, 2807, 900, 750, 2, 'h'],
  ['renault-captur', 'Renault', 'Captur', 'suv', 4230, 1800, 1570, 2640, 860, 670, 2, 'h', 'r'],
  ['renault-clio', 'Renault', 'Clio', 'hatch', 4060, 1735, 1450, 2590, 840, 620, 2, 'h'],
  ['renault-kadjar', 'Renault', 'Kadjar', 'suv', 4450, 1840, 1610, 2646, 910, 700, 2, 'h', 'r'],
  ['renault-kangoo', 'Renault', 'Kangoo', 'van', 4280, 1830, 1810, 2700, 870, 640, 2, 'v'],
  ['renault-koleos', 'Renault', 'Koleos', 'suv', 4670, 1840, 1670, 2705, 930, 720, 2, 'h', 'r'],
  ['renault-megane', 'Renault', 'Megane', 'hatch', 4360, 1810, 1450, 2670, 910, 640, 2, 'h'],
  ['renault-scenic', 'Renault', 'Scenic', 'hatch', 4370, 1840, 1640, 2700, 880, 650, 2, 'v'],
  ['renault-trafic', 'Renault', 'Trafic', 'van', 5000, 1950, 1970, 3100, 930, 670, 2, 'v'],
  ['seat-ateca', 'Seat', 'Ateca', 'suv', 4370, 1840, 1620, 2640, 880, 700, 2, 'h', 'r'],
  ['seat-ibiza', 'Seat', 'Ibiza', 'hatch', 4060, 1750, 1450, 2530, 850, 620, 2, 'h'],
  ['seat-leon', 'Seat', 'Leon', 'hatch', 4300, 1810, 1460, 2640, 860, 640, 2, 'h'],
  ['skoda-fabia', 'Škoda', 'Fabia', 'hatch', 4000, 1730, 1470, 2470, 830, 610, 2, 'h'],
  ['skoda-kamiq', 'Škoda', 'Kamiq', 'suv', 4240, 1790, 1540, 2650, 830, 670, 2, 'h', 'r'],
  ['skoda-karoq', 'Škoda', 'Karoq', 'suv', 4380, 1840, 1610, 2640, 880, 700, 2, 'h', 'r'],
  ['skoda-kodiaq', 'Škoda', 'Kodiaq', 'suv', 4700, 1880, 1670, 2790, 900, 720, 2, 'h', 'r'],
  ['skoda-octavia', 'Škoda', 'Octavia', 'saloon', 4670, 1815, 1460, 2686, 880, 650, 2, 'h'],
  ['skoda-octavia-combi', 'Škoda', 'Octavia Combi', 'hatch', 4670, 1815, 1470, 2686, 880, 650, 2, 'h', 'r'],
  ['skoda-superb', 'Škoda', 'Superb', 'saloon', 4860, 1865, 1470, 2840, 920, 670, 2, 'h'],
  ['skoda-yeti', 'Škoda', 'Yeti', 'suv', 4220, 1790, 1690, 2580, 880, 680, 2, 'h', 'r'],
  ['ssangyong-korando', 'SsangYong', 'Korando', 'suv', 4430, 1850, 1650, 2660, 880, 710, 2, 'h', 'r'],
  ['ssangyong-rexton', 'SsangYong', 'Rexton', 'suv', 4850, 1960, 1820, 2865, 880, 770, 2, 'h', 'r'],
  ['subaru-forester', 'Subaru', 'Forester', 'suv', 4620, 1810, 1730, 2670, 930, 710, 2, 'h', 'r'],
  ['subaru-impreza', 'Subaru', 'Impreza', 'hatch', 4420, 1750, 1480, 2620, 900, 640, 2, 'h'],
  ['subaru-outback', 'Subaru', 'Outback', 'hatch', 4820, 1840, 1680, 2745, 960, 710, 2, 'h', 'r'],
  ['subaru-xv', 'Subaru', 'XV', 'suv', 4460, 1800, 1610, 2665, 920, 700, 2, 'h', 'r'],
  ['suzuki-grand-vitara', 'Suzuki', 'Grand Vitara', 'suv', 4500, 1810, 1690, 2640, 830, 720, 2, 'v', 'sr'],
  ['suzuki-ignis', 'Suzuki', 'Ignis', 'hatch', 3700, 1690, 1600, 2435, 760, 620, 2, 'v', 'r'],
  ['suzuki-jimny-old', 'Suzuki', 'Jimny (1998–2018)', 'suv', 3645, 1600, 1705, 2250, 670, 680, 1, 'low', 's'],
  ['suzuki-jimny', 'Suzuki', 'Jimny (2018+)', 'box', 3645, 1645, 1725, 2250, 660, 690, 1, 'low', 's'],
  ['suzuki-samurai', 'Suzuki', 'Samurai', 'box', 3430, 1530, 1660, 2030, 640, 690, 1, 'low', 's'],
  ['suzuki-swift', 'Suzuki', 'Swift', 'hatch', 3850, 1735, 1495, 2450, 820, 610, 2, 'v'],
  ['suzuki-sx4', 'Suzuki', 'SX4', 'hatch', 4140, 1755, 1600, 2500, 870, 640, 2, 'v', 'r'],
  ['suzuki-sx4-s-cross', 'Suzuki', 'SX4 S-Cross', 'suv', 4300, 1785, 1590, 2600, 890, 670, 2, 'h', 'r'],
  ['suzuki-vitara', 'Suzuki', 'Vitara (2015+)', 'suv', 4175, 1775, 1610, 2500, 880, 670, 2, 'h', 'r'],
  ['tesla-model-3', 'Tesla', 'Model 3', 'saloon', 4690, 1850, 1445, 2875, 840, 670, 2, 'h'],
  ['tesla-model-y', 'Tesla', 'Model Y', 'suv', 4750, 1920, 1625, 2890, 840, 710, 2, 'h'],
  ['toyota-auris-corolla', 'Toyota', 'Auris / Corolla', 'hatch', 4350, 1780, 1460, 2620, 930, 640, 2, 'h'],
  ['toyota-c-hr', 'Toyota', 'C-HR', 'suv', 4370, 1795, 1560, 2640, 930, 690, 2, 'h'],
  ['toyota-corolla-sedan', 'Toyota', 'Corolla Sedan', 'saloon', 4630, 1780, 1450, 2700, 940, 640, 2, 'h'], // i18n-ignore: nume de model
  ['toyota-hilux', 'Toyota', 'Hilux', 'pickup', 5330, 1855, 1815, 3085, 990, 770, 2, 'v'],
  ['toyota-lc-200', 'Toyota', 'Land Cruiser 100 / 200', 'box', 4950, 1970, 1880, 2850, 900, 800, 2, 'h', 'r'],
  ['toyota-land-cruiser-70', 'Toyota', 'Land Cruiser 70', 'box', 4900, 1790, 1940, 2730, 900, 790, 2, 'v', 's'],
  ['toyota-lc-prado', 'Toyota', 'Land Cruiser Prado', 'box', 4840, 1885, 1880, 2790, 890, 780, 2, 'v', 'r'],
  ['toyota-rav4', 'Toyota', 'RAV4', 'suv', 4600, 1855, 1685, 2690, 920, 710, 2, 'h', 'r'],
  ['toyota-yaris', 'Toyota', 'Yaris', 'hatch', 3950, 1700, 1500, 2520, 800, 610, 2, 'h'],
  ['uaz-hunter', 'UAZ', 'Hunter', 'box', 4100, 1730, 2025, 2380, 720, 760, 2, 'r', 's'],
  ['vw-amarok', 'Volkswagen', 'Amarok', 'pickup', 5250, 1950, 1830, 3100, 900, 770, 2, 'v'],
  ['vw-caddy', 'Volkswagen', 'Caddy', 'van', 4500, 1855, 1800, 2755, 880, 650, 2, 'v'],
  ['vw-golf', 'Volkswagen', 'Golf', 'hatch', 4260, 1790, 1470, 2630, 860, 640, 2, 'h'],
  ['vw-golf-variant', 'Volkswagen', 'Golf Variant', 'hatch', 4570, 1800, 1490, 2635, 870, 640, 2, 'h', 'r'],
  ['vw-passat', 'Volkswagen', 'Passat', 'saloon', 4770, 1830, 1470, 2750, 900, 660, 2, 'h'],
  ['vw-passat-variant', 'Volkswagen', 'Passat Variant', 'hatch', 4770, 1830, 1490, 2750, 900, 660, 2, 'h', 'r'],
  ['vw-polo', 'Volkswagen', 'Polo', 'hatch', 4000, 1700, 1460, 2500, 830, 610, 2, 'h'],
  ['vw-t-cross', 'Volkswagen', 'T-Cross', 'suv', 4110, 1760, 1570, 2560, 830, 660, 2, 'h', 'r'],
  ['vw-t-roc', 'Volkswagen', 'T-Roc', 'suv', 4230, 1820, 1570, 2600, 840, 680, 2, 'h', 'r'],
  ['vw-tiguan', 'Volkswagen', 'Tiguan', 'suv', 4490, 1840, 1670, 2680, 880, 710, 2, 'h', 'r'],
  ['vw-touareg', 'Volkswagen', 'Touareg', 'suv', 4800, 1940, 1730, 2890, 890, 760, 2, 'h', 'r'],
  ['vw-transporter', 'Volkswagen', 'Transporter', 'van', 4900, 1900, 1970, 3000, 900, 680, 2, 'v'],
  ['volvo-v60', 'Volvo', 'V60', 'hatch', 4640, 1860, 1480, 2780, 880, 660, 2, 'v', 'r'],
  ['volvo-v70-xc70', 'Volvo', 'V70 / XC70', 'hatch', 4830, 1870, 1590, 2815, 920, 690, 2, 'v', 'r'],
  ['volvo-xc40', 'Volvo', 'XC40', 'suv', 4430, 1865, 1650, 2700, 870, 720, 2, 'v', 'r'],
  ['volvo-xc60', 'Volvo', 'XC60', 'suv', 4690, 1900, 1660, 2860, 870, 740, 2, 'v', 'r'],
  ['volvo-xc90', 'Volvo', 'XC90', 'suv', 4870, 1920, 1770, 2900, 900, 760, 2, 'v', 'r'],
  // forme generale, pentru orice altă mașină
  ['any-suv', '', 'SUV', 'suv', 4500, 1840, 1680, 2670, 880, 710, 2, 'h', 'r'], // i18n-ignore: tradus la afișare
  ['any-4x4-short', '', 'Mașină de teren scurtă', 'box', 3850, 1750, 1850, 2350, 680, 760, 1, 'v', 's'], // i18n-ignore: tradus la afișare
  ['any-4x4-long', '', 'Mașină de teren lungă', 'box', 4750, 1850, 1880, 2820, 760, 780, 2, 'v', 'sr'], // i18n-ignore: tradus la afișare
  ['any-pickup', '', 'Pickup', 'pickup', 5300, 1850, 1800, 3100, 900, 770, 2, 'v'], // i18n-ignore: tradus la afișare
  ['any-hatch', '', 'Mașină mică', 'hatch', 4080, 1760, 1480, 2550, 820, 620, 2, 'v'], // i18n-ignore: tradus la afișare
  ['any-sedan', '', 'Sedan', 'saloon', 4600, 1800, 1470, 2680, 870, 640, 2, 'h'], // i18n-ignore: tradus la afișare
  ['any-wagon', '', 'Break', 'hatch', 4650, 1820, 1490, 2700, 890, 640, 2, 'h', 'r'], // i18n-ignore: tradus la afișare
  ['any-van', '', 'Dubă sau monovolum', 'van', 4700, 1900, 1900, 2900, 900, 660, 2, 'v'], // i18n-ignore: tradus la afișare
]

export const CARS: Car[] = ROWS.map(([id, make, name, shape, l, w, h, wb, fo, tyre, doors, lamps, x = '']) => ({
  id, make, name, shape, l, w, h, wb, fo, tyre, doors, lamps, spare: x.includes('s'), rails: x.includes('r'),
}))

/** null și pentru un id care nu mai există: rămâne desenul de dinainte */
export const carById = (id: string | null | undefined): Car | null => CARS.find((c) => c.id === id) ?? null

/** Mărcile din listă, în ordine alfabetică. */
export const MAKES: string[] = [...new Set(CARS.map((c) => c.make).filter(Boolean))]

/** Ce se scrie lângă desen: numele scris de om, dacă modelul lui nu e în listă. Formele generale se traduc la afișare. */
export const carName = (v: { id: string | null; name?: string }, tr: (s: string) => string): string | null => {
  const c = carById(v.id)
  return c && (c.make ? `${c.make} ${c.name}` : v.name || tr(c.name))
}

export const CAR_COLORS = [
  { id: 'silver', label: 'Argintiu', hex: '#c9ced6' }, // i18n-ignore: tradus la afișare
  { id: 'white', label: 'Alb', hex: '#f1f3f5' }, // i18n-ignore: tradus la afișare
  { id: 'black', label: 'Negru', hex: '#3a3f47' }, // i18n-ignore: tradus la afișare
  { id: 'grey', label: 'Gri', hex: '#7c848f' }, // i18n-ignore: tradus la afișare
  { id: 'red', label: 'Roșu', hex: '#cf3730' }, // i18n-ignore: tradus la afișare
  { id: 'orange', label: 'Portocaliu', hex: '#e8812c' }, // i18n-ignore: tradus la afișare
  { id: 'yellow', label: 'Galben', hex: '#e6d23a' }, // i18n-ignore: tradus la afișare
  { id: 'green', label: 'Verde', hex: '#4f7a52' }, // i18n-ignore: tradus la afișare
  { id: 'blue', label: 'Albastru', hex: '#3672bd' }, // i18n-ignore: tradus la afișare
  { id: 'beige', label: 'Bej', hex: '#c7b28c' }, // i18n-ignore: tradus la afișare
  { id: 'brown', label: 'Maro', hex: '#7d5a40' }, // i18n-ignore: tradus la afișare
] as const
export type CarColor = (typeof CAR_COLORS)[number]['id']
export const carHex = (id: string) => (CAR_COLORS.find((c) => c.id === id) ?? CAR_COLORS[0]).hex

/** amestec cu alb (k > 0) sau cu negru (k < 0) */
export function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16)
  const to = k > 0 ? 255 : 0
  const mix = (v: number) => Math.round(v + (to - v) * Math.abs(k)).toString(16).padStart(2, '0')
  return `#${mix(n >> 16)}${mix((n >> 8) & 255)}${mix(n & 255)}`
}
