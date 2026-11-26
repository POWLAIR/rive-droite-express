/** Shared domain types, see GLOSSARY.md. Bricks depend on these only. */

export type Scale = "petite" | "moyenne" | "grande";

export const SCALES: Record<Scale, { orders: number; couriers: number }> = {
  petite: { orders: 600, couriers: 10 },
  moyenne: { orders: 3000, couriers: 40 },
  grande: { orders: 9000, couriers: 120 },
};

export interface Order {
  id: string;
  /** ISO 8601 timestamp of the order. */
  placedAt: string;
  /** Address as typed by the customer, possibly with typos. */
  typedAddress: string;
  /** Expected address id in the referential, null when it does not exist. */
  expectedAddressId: string | null;
  /** Deadline: placedAt + 2 hours. */
  deadline: string;
  volumeLiters: number;
  amountEuros: number;
}

export interface Courier {
  id: string;
  /** Start node on the road network. */
  startNode: string;
  capacityLiters: number;
}
