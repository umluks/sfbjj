import type { Technique } from '../models/technique';

export interface ITechniqueRepository {
  getTechniques(
    statusFilter?: 'aprovado' | 'pendente' | 'rejeitado' | 'todos'
  ): Promise<Technique[]>;
  createTechnique(
    technique: Omit<Technique, 'id' | 'created_at'>
  ): Promise<Technique>;
  validateTechnique(
    id: number,
    status: 'aprovado' | 'rejeitado',
    feedback?: string,
    adminName?: string
  ): Promise<Technique>;
  updateTechnique(id: number, technique: Partial<Technique>): Promise<void>;
  deleteTechnique(id: number): Promise<void>;
}
