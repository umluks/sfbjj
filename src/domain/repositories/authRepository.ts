import type { LoggedUser } from '../models/auth';

export interface StudentRegistrationPayload {
  cpf?: string;
  [key: string]: unknown;
}

export interface ResetPasswordPayload {
  identifier: string;
  confirmationData: string;
  newPasswordString: string;
}

export interface IAuthRepository {
  login(identifier: string, passwordString: string): Promise<LoggedUser>;
  registerStudent(studentData: StudentRegistrationPayload): Promise<unknown>;
  checkStudentActive(alunoId: number): Promise<boolean>;
  resetPassword(params: ResetPasswordPayload): Promise<{ message: string }>;
}
