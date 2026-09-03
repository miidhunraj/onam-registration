import { api } from "../api/client";

export interface RegisterInput {
  fullName: string;
  collegeId: string;
  department: string;
  year: string;
  phone: string;
  email: string;
}

export interface RegisterResult {
  registrationNumber: string;
  statusToken: string;
}

export async function registerAttendee(input: RegisterInput): Promise<RegisterResult> {
  return api.post("/registrations", input);
}
