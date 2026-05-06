export type UserRole = "etudiant" | "admin" | "super_admin";

export interface User {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  promo?: string;
  bio?: string;
  licence?: string;
  role: UserRole;
  associations: string[]; // array of association IDs
  pendingAssociations: string[]; // array of association IDs
  adminAssoId?: string;
  adminAssoNom?: string;
}

export interface Association {
  id: string;
  nom: string;
  sport: string;
  description?: string;
}

export interface Message {
  id: string;
  assoId: string;
  text: string;
  userId: string;
  userName: string;
  createdAt: any; // Firestore Timestamp or Date
  temporary?: boolean;
}

export interface Event {
  id: string;
  assoId: string;
  date: string;
  heure: string;
  lieu: string;
  status: "a_venir" | "joue";
  score?: string;
  pointsGagnes?: number;
  presences?: { [userId: string]: "present" | "absent" };
  createdAt: any; // Firestore Timestamp
}
