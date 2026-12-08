import { z } from 'zod';
import type { OpportunityDto } from '@vht/shared';
import type {
  OpportunityRecord,
  OpportunityRepository,
} from '../repositories/opportunityRepository';

export interface ValidationIssue {
  field: string;
  message: string;
}

export class ValidationError extends Error {
  constructor(public readonly issues: ValidationIssue[]) {
    super('Validation failed');
    this.name = 'ValidationError';
  }
}

const createOpportunitySchema = z.object({
  title: z
    .string({ message: 'Title is required' })
    .trim()
    .min(1, 'Title is required')
    .max(120, 'Title must be at most 120 characters'),
  description: z
    .string({ message: 'Description is required' })
    .trim()
    .min(1, 'Description is required')
    .max(2000, 'Description must be at most 2000 characters'),
  // Past dates are allowed on purpose: hours can only be confirmed after the activity date (VHT-16).
  date: z
    .string({ message: 'Date is required' })
    .refine((value) => !Number.isNaN(Date.parse(value)), 'Date must be a valid date')
    .transform((value) => new Date(value)),
  places: z
    .number({ message: 'Places must be a whole number' })
    .int('Places must be a whole number')
    .min(1, 'Places must be at least 1'),
});

function toDto(record: OpportunityRecord): OpportunityDto {
  return { ...record, date: record.date.toISOString() };
}

export class OpportunityService {
  constructor(private readonly repository: OpportunityRepository) {}

  /** `ngoId` comes from the logged-in user, never from the request body. */
  async create(ngoId: number, input: unknown): Promise<OpportunityDto> {
    const result = createOpportunitySchema.safeParse(input);
    if (!result.success) {
      throw new ValidationError(
        result.error.issues.map((issue) => ({
          field: issue.path.map(String).join('.'),
          message: issue.message,
        })),
      );
    }
    const saved = await this.repository.create({ ngoId, ...result.data });
    return toDto(saved);
  }

  async listOwn(ngoId: number): Promise<OpportunityDto[]> {
    const records = await this.repository.findByNgo(ngoId);
    return records.map(toDto);
  }
}
