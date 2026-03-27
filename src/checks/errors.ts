export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class RequiredFieldsError extends Error {
  missingFields: string[];
  
  constructor(missingFields: string[]) {
    super(`Missing required fields: ${missingFields.join(', ')}`);
    this.name = 'RequiredFieldsError';
    this.missingFields = missingFields;
  }
}

export class TypeError extends Error {
  expectedType: string;
  actualType: string;
  fieldName: string;
  
  constructor(fieldName: string, expectedType: string, actualType: string) {
    super(`Field "${fieldName}" expected type ${expectedType}, got ${actualType}`);
    this.name = 'TypeError';
    this.fieldName = fieldName;
    this.expectedType = expectedType;
    this.actualType = actualType;
  }
}

export class ResponseError extends Error {
  statusCode: number;
  
  constructor(statusCode: number, message: string) {
    super(message);
    this.name = 'ResponseError';
    this.statusCode = statusCode;
  }
}

export class TimeoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TimeoutError';
  }
}
