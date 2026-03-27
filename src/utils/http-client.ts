import http, { Response } from 'k6/http';
import { config, getUrl, getFullUrl } from './config';

export interface RequestOptions {
  headers?: Record<string, string>;
  tags?: Record<string, string>;
}

export interface ApiResponse<T = unknown> {
  response: Response;
  data: T;
  success: boolean;
  error?: string;
}

const defaultHeaders: Record<string, string> = {
  'Content-Type': 'application/json',
  'Accept': 'application/json',
  'X-Request-ID': `${__VU}-${__ITER}`,
};

export function get<T>(endpoint: string, options: RequestOptions = {}): ApiResponse<T> {
  const url = getUrl(endpoint);
  const headers = { ...defaultHeaders, ...options.headers };
  
  try {
    const response = http.get(url, { 
      headers, 
      tags: options.tags,
      timeout: `${config.timeouts.socket}ms`,
    });
    
    return parseResponse<T>(response);
  } catch (error) {
    return {
      response: null as unknown as Response,
      data: null as unknown as T,
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

export function post<T, R = unknown>(endpoint: string, body: T, options: RequestOptions = {}): ApiResponse<R> {
  const url = getUrl(endpoint);
  const headers = { ...defaultHeaders, ...options.headers };
  
  try {
    const response = http.post(url, JSON.stringify(body), { 
      headers, 
      tags: options.tags,
      timeout: `${config.timeouts.socket}ms`,
    });
    
    return parseResponse<R>(response);
  } catch (error) {
    return {
      response: null as unknown as Response,
      data: null as unknown as R,
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

export function put<T, R = unknown>(endpoint: string, body: T, options: RequestOptions = {}): ApiResponse<R> {
  const url = getUrl(endpoint);
  const headers = { ...defaultHeaders, ...options.headers };
  
  try {
    const response = http.put(url, JSON.stringify(body), { 
      headers, 
      tags: options.tags,
      timeout: `${config.timeouts.socket}ms`,
    });
    
    return parseResponse<R>(response);
  } catch (error) {
    return {
      response: null as unknown as Response,
      data: null as unknown as R,
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

export function patch<T, R = unknown>(endpoint: string, body: Partial<T>, options: RequestOptions = {}): ApiResponse<R> {
  const url = getUrl(endpoint);
  const headers = { ...defaultHeaders, ...options.headers };
  
  try {
    const response = http.patch(url, JSON.stringify(body), { 
      headers, 
      tags: options.tags,
      timeout: `${config.timeouts.socket}ms`,
    });
    
    return parseResponse<R>(response);
  } catch (error) {
    return {
      response: null as unknown as Response,
      data: null as unknown as R,
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

export function del<R = unknown>(endpoint: string, options: RequestOptions = {}): ApiResponse<R> {
  const url = getUrl(endpoint);
  const headers = { ...defaultHeaders, ...options.headers };
  
  try {
    const response = http.del(url, null, { 
      headers, 
      tags: options.tags,
      timeout: `${config.timeouts.socket}ms`,
    });
    
    return parseResponse<R>(response);
  } catch (error) {
    return {
      response: null as unknown as Response,
      data: null as unknown as R,
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

export function getById<T>(endpoint: string, id: number | string, options: RequestOptions = {}): ApiResponse<T> {
  const url = getFullUrl(endpoint, id);
  const headers = { ...defaultHeaders, ...options.headers };
  
  try {
    const response = http.get(url, { 
      headers, 
      tags: options.tags,
      timeout: `${config.timeouts.socket}ms`,
    });
    
    return parseResponse<T>(response);
  } catch (error) {
    return {
      response: null as unknown as Response,
      data: null as unknown as T,
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

function parseResponse<T>(response: Response): ApiResponse<T> {
  const success = response.status >= 200 && response.status < 300;
  let data: T;
  let error: string | undefined;
  
  try {
    data = response.json() as T;
  } catch {
    data = response.body as unknown as T;
    if (!success) {
      error = `Failed to parse response: ${response.body}`;
    }
  }
  
  if (!success && !error) {
    error = `HTTP ${response.status}: ${response.status_text}`;
  }
  
  return { response, data, success, error };
}
