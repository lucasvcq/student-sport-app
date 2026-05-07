export interface UserRole {
  role: "user" | "admin" | "super_admin";
  adminAssoId?: string;
}

export interface Association {
  id: string;
  nom: string;
  sport: string;
  description?: string;
}

export interface Event {
  id: string;
  assoId: string;
  assoNom: string;
  createdAt: any; // Firestore Timestamp
  date: string;
  heure: string;
  lieu: string;
  status: "a_venir" | "joue" | "annule";
  titre: string;
  type: "match" | "entrainement" | "autre";
  presences?: { [userId: string]: "present" | "absent" };
  convoques?: string[];
  score?: string;
  resultat?: "victoire" | "nul" | "defaite";
  pointsGagnes?: number;
}

export interface UserProfile {
  id: string;
  nom: string;
  prenom: string;
  promo: string;
  licence?: string;
  bio?: string;
  email: string;
  role: string;
  associations?: string[];
  pendingAssociations?: string[];
}
