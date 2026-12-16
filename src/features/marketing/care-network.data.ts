/**
 * Data behind the landing page's care network: doctors across the top, patients along the bottom, and the
 * assignments that join them. Slots are numbered from the middle outward (0 is the centered doctor and the
 * centered patient), so the picture stays symmetric on any screen width.
 */

export interface NetworkDoctor {
  /** Slot along the top row. */
  slot: number;
  initials: string;
}

export interface NetworkPatient {
  /** Slot along the bottom row. */
  slot: number;
  letter: string;
}

export type NetworkEdge = readonly [doctor: number, patient: number];

/** The doctor whose caseload is on show. */
export const FEATURED_DOCTOR = { slot: 0, initials: 'NK', name: 'Dr. Nadia Karim', caseload: 212 } as const;

/** Patients on the featured doctor's caseload. */
export const FEATURED_PATIENTS: readonly number[] = [-5, -3, -2, -1, 0, 2];

/** A patient who has two doctors, drawn in the patient color to show the second one. */
export const SHARED_PATIENT = {
  slot: -2,
  name: 'Farzana Akter',
  note: 'Shared by two doctors',
  otherDoctor: 2,
} as const;

/** A patient nobody is caring for yet. */
export const WAITING_PATIENT = { slot: 6, name: 'Rafiq Islam', note: 'Waiting for a doctor' } as const;

// Slots -7..7 are the drawn composition. Slots -1 and 1 sit under the featured doctor's pill.
const DOCTOR_INITIALS: Record<number, string> = {
  [-7]: 'IC',
  [-6]: 'RH',
  [-5]: 'SS',
  [-4]: 'KA',
  [-3]: 'LB',
  [-2]: 'MH',
  [-1]: 'TB',
  0: 'NK',
  1: 'AN',
  2: 'FS',
  3: 'JB',
  4: 'SM',
  5: 'ZK',
  6: 'OH',
  7: 'RB',
};

// Slots -13..13, left to right.
const PATIENT_LETTERS = 'ATFSNJRHMSKFLNRDSRARFTNRASJ';

const DRAWN_EDGES: readonly NetworkEdge[] = [
  [-7, -13],
  [-7, -11],
  [-7, -9],
  [-6, -12],
  [-6, -10],
  [-6, -8],
  [-6, -6],
  [-5, -6],
  [-5, -5],
  [-4, -11],
  [-4, -9],
  [-4, -7],
  [-3, -8],
  [-2, -3],
  [-2, -2],
  [-2, 0],
  [-1, -5],
  [-1, 1],
  [0, -5],
  [0, -3],
  [0, -2],
  [0, -1],
  [0, 0],
  [0, 2],
  [1, -4],
  [1, -2],
  [1, 2],
  [1, 5],
  [2, -2],
  [2, -1],
  [2, 8],
  [2, 9],
  [3, 9],
  [4, 4],
  [4, 5],
  [5, 3],
  [5, 11],
  [6, 7],
  [6, 10],
  [6, 12],
  [7, 11],
  [7, 13],
];

/** How far the picture reaches on ultra-wide screens. Beyond the drawn composition it continues the pattern. */
export const WIDE_REACH = { doctors: 14, patients: 24 } as const;

/** Tiny deterministic generator so the extension never changes between renders. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function extend(reachDoctors: number, reachPatients: number): NetworkEdge[] {
  const rand = seeded(7);
  const edges: NetworkEdge[] = [];
  for (let side = -1; side <= 1; side += 2) {
    for (let d = 8; d <= reachDoctors; d += 1) {
      const doctor = d * side;
      const count = 1 + Math.floor(rand() * 3);
      const picked = new Set<number>();
      for (let i = 0; i < count; i += 1) {
        const centre = Math.round(d * 1.8);
        const patient = Math.min(reachPatients, Math.max(14, centre + Math.round((rand() - 0.5) * 12)));
        picked.add(patient * side);
      }
      for (const patient of picked) edges.push([doctor, patient]);
    }
  }
  return edges;
}

export function networkDoctors(reach: number): NetworkDoctor[] {
  const out: NetworkDoctor[] = [];
  const spare = ['PL', 'WQ', 'GD', 'EH', 'UM', 'YS', 'BN'];
  for (let slot = -reach; slot <= reach; slot += 1) {
    const initials =
      DOCTOR_INITIALS[slot] ?? spare[(Math.abs(slot) + (slot < 0 ? 3 : 0)) % spare.length] ?? 'DR';
    out.push({ slot, initials });
  }
  return out;
}

export function networkPatients(reach: number): NetworkPatient[] {
  const out: NetworkPatient[] = [];
  const spare = 'NRASJTKMFDLH';
  for (let slot = -reach; slot <= reach; slot += 1) {
    const inDrawn = slot >= -13 && slot <= 13;
    const letter = inDrawn
      ? (PATIENT_LETTERS[slot + 13] ?? 'N')
      : (spare[(Math.abs(slot) * 5 + (slot < 0 ? 2 : 0)) % spare.length] ?? 'N');
    out.push({ slot, letter });
  }
  return out;
}

export function networkEdges(reachDoctors: number, reachPatients: number): NetworkEdge[] {
  const extra = extend(WIDE_REACH.doctors, WIDE_REACH.patients).filter(
    ([d, p]) => Math.abs(d) <= reachDoctors && Math.abs(p) <= reachPatients,
  );
  return [...DRAWN_EDGES, ...extra];
}

export function isFeaturedEdge([doctor, patient]: NetworkEdge): boolean {
  return doctor === FEATURED_DOCTOR.slot && FEATURED_PATIENTS.includes(patient);
}

export function isSharedEdge([doctor, patient]: NetworkEdge): boolean {
  return doctor === SHARED_PATIENT.otherDoctor && patient === SHARED_PATIENT.slot;
}
