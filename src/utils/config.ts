import { Options } from 'k6/options';

export const config = {
  baseUrl: 'https://jsonplaceholder.typicode.com',
  apiVersion: 'v1',
  
  endpoints: {
    posts: '/posts',
    users: '/users',
    comments: '/comments',
    albums: '/albums',
    photos: '/photos',
    todos: '/todos',
  },

  timeouts: {
    connect: 10 * 1000,
    socket: 30 * 1000,
  },

  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.95'],
  },
};

export function getUrl(endpoint: string): string {
  return `${config.baseUrl}${endpoint}`;
}

export function getFullUrl(endpoint: string, id?: number | string): string {
  const base = getUrl(endpoint);
  return id ? `${base}/${id}` : base;
}

export function getDefaultOptions(): Options {
  return {
    noConnectionReuse: false,
    hosts: {
      'jsonplaceholder.typicode.com': '172.16.0.1',
    },
  };
}
