import { Response } from 'k6/http';

export function validateStatus(response: Response, expectedStatus: number): boolean {
  return response.status === expectedStatus;
}

export function validateStatusRange(response: Response, min: number, max: number): boolean {
  return response.status >= min && response.status <= max;
}

export function validateContentType(response: Response, expectedType: string): boolean {
  const contentType = response.headers['Content-Type'] || '';
  return contentType.includes(expectedType);
}

export function validateJsonStructure(
  data: unknown,
  requiredFields: string[]
): { valid: boolean; missingFields: string[] } {
  if (typeof data !== 'object' || data === null) {
    return { valid: false, missingFields: requiredFields };
  }
  
  const obj = data as Record<string, unknown>;
  const missingFields: string[] = [];
  
  for (const field of requiredFields) {
    if (!(field in obj) || obj[field] === undefined) {
      missingFields.push(field);
    }
  }
  
  return { valid: missingFields.length === 0, missingFields };
}

export function validateArray(data: unknown, minLength?: number, maxLength?: number): boolean {
  if (!Array.isArray(data)) return false;
  
  if (minLength !== undefined && data.length < minLength) return false;
  if (maxLength !== undefined && data.length > maxLength) return false;
  
  return true;
}

export function validateField(data: unknown, fieldName: string, expectedType: string): boolean {
  if (typeof data !== 'object' || data === null) return false;
  
  const obj = data as Record<string, unknown>;
  const value = obj[fieldName];
  
  if (value === undefined) return false;
  
  const actualType = typeof value;
  if (actualType !== expectedType) return false;
  
  return true;
}

export function validatePost(post: unknown): { valid: boolean; error?: string } {
  if (typeof post !== 'object' || post === null) {
    return { valid: false, error: 'Post must be an object' };
  }
  
  const p = post as Record<string, unknown>;
  const requiredFields = ['id', 'title', 'body', 'userId'];
  
  for (const field of requiredFields) {
    if (!(field in p)) {
      return { valid: false, error: `Missing required field: ${field}` };
    }
  }
  
  if (typeof p.title !== 'string' || p.title.length === 0) {
    return { valid: false, error: 'Title must be a non-empty string' };
  }
  
  if (typeof p.body !== 'string' || p.body.length === 0) {
    return { valid: false, error: 'Body must be a non-empty string' };
  }
  
  if (typeof p.userId !== 'number') {
    return { valid: false, error: 'userId must be a number' };
  }
  
  return { valid: true };
}

export function validateUser(user: unknown): { valid: boolean; error?: string } {
  if (typeof user !== 'object' || user === null) {
    return { valid: false, error: 'User must be an object' };
  }
  
  const u = user as Record<string, unknown>;
  
  if (!('id' in u)) {
    return { valid: false, error: 'Missing required field: id' };
  }
  
  if (typeof u.id !== 'number') {
    return { valid: false, error: 'id must be a number' };
  }
  
  return { valid: true };
}
