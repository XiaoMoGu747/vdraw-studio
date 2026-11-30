/**
 * 元素周期表展示数据（周期 1–6）。
 *
 * column 为 1–18 的列号，与主族/副族旧式族号对应：
 * 1–2 为 ⅠA/ⅡA，3–12 为 ⅢB–ⅡB，13–18 为 ⅢA–ⅧA。
 * 镧系（58–71）放在独立的 f 区行，La 仍保留在 ⅢB 的第 6 周期格内。
 */
export type PeriodicBlock = 'A' | 'B' | 'f';

export interface PeriodicElement {
  atomicNumber: number;
  symbol: string;
  name: string;
  /** 相对原子质量，按展示精度写成字符串。 */
  relativeAtomicMass: string;
  period: number;
  column: number;
  groupLabel: string;
  block: PeriodicBlock;
}

export const PERIODIC_GROUP_LABELS = [
  'ⅠA', 'ⅡA', 'ⅢB', 'ⅣB', 'ⅤB', 'ⅥB', 'ⅦB', 'ⅧB', '',
  'ⅧB', 'ⅠB', 'ⅡB', 'ⅢA', 'ⅣA', 'ⅤA', 'ⅥA', 'ⅦA', 'ⅧA'
] as const;

const A = 'A' as const;
const B = 'B' as const;
const F = 'f' as const;

export const PERIODIC_ELEMENTS: PeriodicElement[] = [
  // 周期 1
  { atomicNumber: 1, symbol: 'H', name: '氢', relativeAtomicMass: '1.008', period: 1, column: 1, groupLabel: 'ⅠA', block: A },
  { atomicNumber: 2, symbol: 'He', name: '氦', relativeAtomicMass: '4.0026', period: 1, column: 18, groupLabel: 'ⅧA', block: A },

  // 周期 2
  { atomicNumber: 3, symbol: 'Li', name: '锂', relativeAtomicMass: '6.94', period: 2, column: 1, groupLabel: 'ⅠA', block: A },
  { atomicNumber: 4, symbol: 'Be', name: '铍', relativeAtomicMass: '9.0122', period: 2, column: 2, groupLabel: 'ⅡA', block: A },
  { atomicNumber: 5, symbol: 'B', name: '硼', relativeAtomicMass: '10.81', period: 2, column: 13, groupLabel: 'ⅢA', block: A },
  { atomicNumber: 6, symbol: 'C', name: '碳', relativeAtomicMass: '12.011', period: 2, column: 14, groupLabel: 'ⅣA', block: A },
  { atomicNumber: 7, symbol: 'N', name: '氮', relativeAtomicMass: '14.007', period: 2, column: 15, groupLabel: 'ⅤA', block: A },
  { atomicNumber: 8, symbol: 'O', name: '氧', relativeAtomicMass: '15.999', period: 2, column: 16, groupLabel: 'ⅥA', block: A },
  { atomicNumber: 9, symbol: 'F', name: '氟', relativeAtomicMass: '18.998', period: 2, column: 17, groupLabel: 'ⅦA', block: A },
  { atomicNumber: 10, symbol: 'Ne', name: '氖', relativeAtomicMass: '20.180', period: 2, column: 18, groupLabel: 'ⅧA', block: A },

  // 周期 3
  { atomicNumber: 11, symbol: 'Na', name: '钠', relativeAtomicMass: '22.990', period: 3, column: 1, groupLabel: 'ⅠA', block: A },
  { atomicNumber: 12, symbol: 'Mg', name: '镁', relativeAtomicMass: '24.305', period: 3, column: 2, groupLabel: 'ⅡA', block: A },
  { atomicNumber: 13, symbol: 'Al', name: '铝', relativeAtomicMass: '26.982', period: 3, column: 13, groupLabel: 'ⅢA', block: A },
  { atomicNumber: 14, symbol: 'Si', name: '硅', relativeAtomicMass: '28.085', period: 3, column: 14, groupLabel: 'ⅣA', block: A },
  { atomicNumber: 15, symbol: 'P', name: '磷', relativeAtomicMass: '30.974', period: 3, column: 15, groupLabel: 'ⅤA', block: A },
  { atomicNumber: 16, symbol: 'S', name: '硫', relativeAtomicMass: '32.06', period: 3, column: 16, groupLabel: 'ⅥA', block: A },
  { atomicNumber: 17, symbol: 'Cl', name: '氯', relativeAtomicMass: '35.45', period: 3, column: 17, groupLabel: 'ⅦA', block: A },
  { atomicNumber: 18, symbol: 'Ar', name: '氩', relativeAtomicMass: '39.948', period: 3, column: 18, groupLabel: 'ⅧA', block: A },

  // 周期 4
  { atomicNumber: 19, symbol: 'K', name: '钾', relativeAtomicMass: '39.098', period: 4, column: 1, groupLabel: 'ⅠA', block: A },
  { atomicNumber: 20, symbol: 'Ca', name: '钙', relativeAtomicMass: '40.078', period: 4, column: 2, groupLabel: 'ⅡA', block: A },
  { atomicNumber: 21, symbol: 'Sc', name: '钪', relativeAtomicMass: '44.956', period: 4, column: 3, groupLabel: 'ⅢB', block: B },
  { atomicNumber: 22, symbol: 'Ti', name: '钛', relativeAtomicMass: '47.867', period: 4, column: 4, groupLabel: 'ⅣB', block: B },
  { atomicNumber: 23, symbol: 'V', name: '钒', relativeAtomicMass: '50.942', period: 4, column: 5, groupLabel: 'ⅤB', block: B },
  { atomicNumber: 24, symbol: 'Cr', name: '铬', relativeAtomicMass: '51.996', period: 4, column: 6, groupLabel: 'ⅥB', block: B },
  { atomicNumber: 25, symbol: 'Mn', name: '锰', relativeAtomicMass: '54.938', period: 4, column: 7, groupLabel: 'ⅦB', block: B },
  { atomicNumber: 26, symbol: 'Fe', name: '铁', relativeAtomicMass: '55.845', period: 4, column: 8, groupLabel: 'ⅧB', block: B },
  { atomicNumber: 27, symbol: 'Co', name: '钴', relativeAtomicMass: '58.933', period: 4, column: 9, groupLabel: 'ⅧB', block: B },
  { atomicNumber: 28, symbol: 'Ni', name: '镍', relativeAtomicMass: '58.693', period: 4, column: 10, groupLabel: 'ⅧB', block: B },
  { atomicNumber: 29, symbol: 'Cu', name: '铜', relativeAtomicMass: '63.546', period: 4, column: 11, groupLabel: 'ⅠB', block: B },
  { atomicNumber: 30, symbol: 'Zn', name: '锌', relativeAtomicMass: '65.38', period: 4, column: 12, groupLabel: 'ⅡB', block: B },
  { atomicNumber: 31, symbol: 'Ga', name: '镓', relativeAtomicMass: '69.723', period: 4, column: 13, groupLabel: 'ⅢA', block: A },
  { atomicNumber: 32, symbol: 'Ge', name: '锗', relativeAtomicMass: '72.630', period: 4, column: 14, groupLabel: 'ⅣA', block: A },
  { atomicNumber: 33, symbol: 'As', name: '砷', relativeAtomicMass: '74.922', period: 4, column: 15, groupLabel: 'ⅤA', block: A },
  { atomicNumber: 34, symbol: 'Se', name: '硒', relativeAtomicMass: '78.971', period: 4, column: 16, groupLabel: 'ⅥA', block: A },
  { atomicNumber: 35, symbol: 'Br', name: '溴', relativeAtomicMass: '79.904', period: 4, column: 17, groupLabel: 'ⅦA', block: A },
  { atomicNumber: 36, symbol: 'Kr', name: '氪', relativeAtomicMass: '83.798', period: 4, column: 18, groupLabel: 'ⅧA', block: A },

  // 周期 5
  { atomicNumber: 37, symbol: 'Rb', name: '铷', relativeAtomicMass: '85.468', period: 5, column: 1, groupLabel: 'ⅠA', block: A },
  { atomicNumber: 38, symbol: 'Sr', name: '锶', relativeAtomicMass: '87.62', period: 5, column: 2, groupLabel: 'ⅡA', block: A },
  { atomicNumber: 39, symbol: 'Y', name: '钇', relativeAtomicMass: '88.906', period: 5, column: 3, groupLabel: 'ⅢB', block: B },
  { atomicNumber: 40, symbol: 'Zr', name: '锆', relativeAtomicMass: '91.224', period: 5, column: 4, groupLabel: 'ⅣB', block: B },
  { atomicNumber: 41, symbol: 'Nb', name: '铌', relativeAtomicMass: '92.906', period: 5, column: 5, groupLabel: 'ⅤB', block: B },
  { atomicNumber: 42, symbol: 'Mo', name: '钼', relativeAtomicMass: '95.95', period: 5, column: 6, groupLabel: 'ⅥB', block: B },
  { atomicNumber: 43, symbol: 'Tc', name: '锝', relativeAtomicMass: '98', period: 5, column: 7, groupLabel: 'ⅦB', block: B },
  { atomicNumber: 44, symbol: 'Ru', name: '钌', relativeAtomicMass: '101.07', period: 5, column: 8, groupLabel: 'ⅧB', block: B },
  { atomicNumber: 45, symbol: 'Rh', name: '铑', relativeAtomicMass: '102.91', period: 5, column: 9, groupLabel: 'ⅧB', block: B },
  { atomicNumber: 46, symbol: 'Pd', name: '钯', relativeAtomicMass: '106.42', period: 5, column: 10, groupLabel: 'ⅧB', block: B },
  { atomicNumber: 47, symbol: 'Ag', name: '银', relativeAtomicMass: '107.87', period: 5, column: 11, groupLabel: 'ⅠB', block: B },
  { atomicNumber: 48, symbol: 'Cd', name: '镉', relativeAtomicMass: '112.41', period: 5, column: 12, groupLabel: 'ⅡB', block: B },
  { atomicNumber: 49, symbol: 'In', name: '铟', relativeAtomicMass: '114.82', period: 5, column: 13, groupLabel: 'ⅢA', block: A },
  { atomicNumber: 50, symbol: 'Sn', name: '锡', relativeAtomicMass: '118.71', period: 5, column: 14, groupLabel: 'ⅣA', block: A },
  { atomicNumber: 51, symbol: 'Sb', name: '锑', relativeAtomicMass: '121.76', period: 5, column: 15, groupLabel: 'ⅤA', block: A },
  { atomicNumber: 52, symbol: 'Te', name: '碲', relativeAtomicMass: '127.60', period: 5, column: 16, groupLabel: 'ⅥA', block: A },
  { atomicNumber: 53, symbol: 'I', name: '碘', relativeAtomicMass: '126.90', period: 5, column: 17, groupLabel: 'ⅦA', block: A },
  { atomicNumber: 54, symbol: 'Xe', name: '氙', relativeAtomicMass: '131.29', period: 5, column: 18, groupLabel: 'ⅧA', block: A },

  // 周期 6（La 在 ⅢB 主位，Ce–Lu 放入镧系行）
  { atomicNumber: 55, symbol: 'Cs', name: '铯', relativeAtomicMass: '132.91', period: 6, column: 1, groupLabel: 'ⅠA', block: A },
  { atomicNumber: 56, symbol: 'Ba', name: '钡', relativeAtomicMass: '137.33', period: 6, column: 2, groupLabel: 'ⅡA', block: A },
  { atomicNumber: 57, symbol: 'La', name: '镧', relativeAtomicMass: '138.91', period: 6, column: 3, groupLabel: 'ⅢB', block: B },
  { atomicNumber: 72, symbol: 'Hf', name: '铪', relativeAtomicMass: '178.49', period: 6, column: 4, groupLabel: 'ⅣB', block: B },
  { atomicNumber: 73, symbol: 'Ta', name: '钽', relativeAtomicMass: '180.95', period: 6, column: 5, groupLabel: 'ⅤB', block: B },
  { atomicNumber: 74, symbol: 'W', name: '钨', relativeAtomicMass: '183.84', period: 6, column: 6, groupLabel: 'ⅥB', block: B },
  { atomicNumber: 75, symbol: 'Re', name: '铼', relativeAtomicMass: '186.21', period: 6, column: 7, groupLabel: 'ⅦB', block: B },
  { atomicNumber: 76, symbol: 'Os', name: '锇', relativeAtomicMass: '190.23', period: 6, column: 8, groupLabel: 'ⅧB', block: B },
  { atomicNumber: 77, symbol: 'Ir', name: '铱', relativeAtomicMass: '192.22', period: 6, column: 9, groupLabel: 'ⅧB', block: B },
  { atomicNumber: 78, symbol: 'Pt', name: '铂', relativeAtomicMass: '195.08', period: 6, column: 10, groupLabel: 'ⅧB', block: B },
  { atomicNumber: 79, symbol: 'Au', name: '金', relativeAtomicMass: '196.97', period: 6, column: 11, groupLabel: 'ⅠB', block: B },
  { atomicNumber: 80, symbol: 'Hg', name: '汞', relativeAtomicMass: '200.59', period: 6, column: 12, groupLabel: 'ⅡB', block: B },
  { atomicNumber: 81, symbol: 'Tl', name: '铊', relativeAtomicMass: '204.38', period: 6, column: 13, groupLabel: 'ⅢA', block: A },
  { atomicNumber: 82, symbol: 'Pb', name: '铅', relativeAtomicMass: '207.2', period: 6, column: 14, groupLabel: 'ⅣA', block: A },
  { atomicNumber: 83, symbol: 'Bi', name: '铋', relativeAtomicMass: '208.98', period: 6, column: 15, groupLabel: 'ⅤA', block: A },
  { atomicNumber: 84, symbol: 'Po', name: '钋', relativeAtomicMass: '209', period: 6, column: 16, groupLabel: 'ⅥA', block: A },
  { atomicNumber: 85, symbol: 'At', name: '砹', relativeAtomicMass: '210', period: 6, column: 17, groupLabel: 'ⅦA', block: A },
  { atomicNumber: 86, symbol: 'Rn', name: '氡', relativeAtomicMass: '222', period: 6, column: 18, groupLabel: 'ⅧA', block: A },

  // 镧系（周期 6 f 区，独立一行）
  { atomicNumber: 58, symbol: 'Ce', name: '铈', relativeAtomicMass: '140.12', period: 6, column: 4, groupLabel: '镧系', block: F },
  { atomicNumber: 59, symbol: 'Pr', name: '镨', relativeAtomicMass: '140.91', period: 6, column: 5, groupLabel: '镧系', block: F },
  { atomicNumber: 60, symbol: 'Nd', name: '钕', relativeAtomicMass: '144.24', period: 6, column: 6, groupLabel: '镧系', block: F },
  { atomicNumber: 61, symbol: 'Pm', name: '钷', relativeAtomicMass: '145', period: 6, column: 7, groupLabel: '镧系', block: F },
  { atomicNumber: 62, symbol: 'Sm', name: '钐', relativeAtomicMass: '150.36', period: 6, column: 8, groupLabel: '镧系', block: F },
  { atomicNumber: 63, symbol: 'Eu', name: '铕', relativeAtomicMass: '151.96', period: 6, column: 9, groupLabel: '镧系', block: F },
  { atomicNumber: 64, symbol: 'Gd', name: '钆', relativeAtomicMass: '157.25', period: 6, column: 10, groupLabel: '镧系', block: F },
  { atomicNumber: 65, symbol: 'Tb', name: '铽', relativeAtomicMass: '158.93', period: 6, column: 11, groupLabel: '镧系', block: F },
  { atomicNumber: 66, symbol: 'Dy', name: '镝', relativeAtomicMass: '162.50', period: 6, column: 12, groupLabel: '镧系', block: F },
  { atomicNumber: 67, symbol: 'Ho', name: '钬', relativeAtomicMass: '164.93', period: 6, column: 13, groupLabel: '镧系', block: F },
  { atomicNumber: 68, symbol: 'Er', name: '铒', relativeAtomicMass: '167.26', period: 6, column: 14, groupLabel: '镧系', block: F },
  { atomicNumber: 69, symbol: 'Tm', name: '铥', relativeAtomicMass: '168.93', period: 6, column: 15, groupLabel: '镧系', block: F },
  { atomicNumber: 70, symbol: 'Yb', name: '镱', relativeAtomicMass: '173.05', period: 6, column: 16, groupLabel: '镧系', block: F },
  { atomicNumber: 71, symbol: 'Lu', name: '镥', relativeAtomicMass: '174.97', period: 6, column: 17, groupLabel: '镧系', block: F }
];

export function findPeriodicElement(symbol: string): PeriodicElement | null {
  const upper = symbol.trim().toLowerCase();
  return PERIODIC_ELEMENTS.find((element) => element.symbol.toLowerCase() === upper) ?? null;
}
