export type Both = { hi: string; en: string };
export type Media = { url: string; hash: string };
export type Status = "pending" | "returned" | "verified";

/** What the maker tells us. Dictionary fields hold keys from crafts.ts / districts.ts. */
export type Facts = {
  maker: string;
  craft: string;
  district: string;
  material: string;
  technique: string;
  days: number | null;
  price: number | null;
  materialCost: number | null;
};

export type Entry = { type: "created" | "edited" | "returned" | "verified"; at: string; by: string; note: string; prev: string; hash: string };

export type Passport = Facts & {
  code: string;
  status: Status;
  createdAt: string;
  title: Both;
  story: Both;
  transcript: string;
  photo: Media | null;
  voice: Media | null;
  entries: Entry[];
  approval: { by: string; at: string; signature: string; publicKey: string } | null;
  scans: number;
  sample?: boolean;
};

export type Draft = Facts & { title: Both; story: Both; transcript: string };
