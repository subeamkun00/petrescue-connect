import type { Role } from "../store/auth";

export type Species = "DOG" | "CAT" | string;      // ปรับให้ตรง enum จริงใน schema.prisma
export type PetStatus = "AVAILABLE" | "ADOPTED" | string;
export type PetApproval = "PENDING" | "APPROVED" | "REJECTED" | string;
export type AppStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED" | string;

export interface Pet {
  id: number;
  name: string;
  species: Species;
  breed: string | null;
  ageMonths: number;
  gender: string;
  size: string;
  isVaccinated: boolean;
  isNeutered: boolean;
  healthNotes: string | null;
  description: string;
  province: string;
  imageUrls: string[];
  status: PetStatus;
  approval: PetApproval;
  reviewNote: string | null;
  postedById: number;
  createdAt: string;
  postedBy?: { id: number; name: string; phone?: string | null };
  applications?: { applicant?: { id: number; name: string } }[];
}

export interface Application {
  id: number;
  petId: number;
  applicantId: number;
  reason: string;
  housingType: string;
  hasExperience: boolean;
  status: AppStatus;
  shelterNote: string | null;
  createdAt: string;
  pet?: Pet;
}

export interface AdminUser {
  id: number;
  email: string;
  name: string;
  phone: string | null;
  province: string | null;
  avatarUrl: string | null;
  role: Role;
  createdAt: string;
  _count: { pets: number; applications: number };
}

export interface Paged<T> { items: T[]; total: number; page: number; totalPages: number }

export interface Applicant {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
}
export interface IncomingApplication extends Omit<Application, "pet"> {
  pet: Pet;
  applicant: Applicant;
}
export interface ApplicationWithPet extends Omit<Application, "pet"> {
  pet: Pet;
}
export interface PetStats { available: number; adopted: number }

// ใช้ในหน้าแอดมิน (server include postedBy และใบสมัครที่อนุมัติมาด้วย)
export interface AdminPet extends Omit<Pet, "postedBy" | "applications"> {
  postedBy: { name: string; email: string; phone: string | null };
  applications?: {
    reviewedAt: string | null;
    applicant: { id: number; name: string; email: string; phone: string | null };
  }[];
}
