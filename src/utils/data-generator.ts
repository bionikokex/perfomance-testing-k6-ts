export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function randomElement<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

export function randomString(length: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function generateLorem(length: number): string {
  const words = [
    'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit',
    'sed', 'do', 'eiusmod', 'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore',
    'magna', 'aliqua', 'enim', 'ad', 'minim', 'veniam', 'quis', 'nostrud',
    'exercitation', 'ullamco', 'laboris', 'nisi', 'aliquip', 'ex', 'ea', 'commodo',
    'consequat', 'duis', 'aute', 'irure', 'in', 'reprehenderit', 'voluptate',
    'velit', 'esse', 'cillum', 'fugiat', 'nulla', 'pariatur', 'excepteur', 'sint',
    'occaecat', 'cupidatat', 'non', 'proident', 'sunt', 'culpa', 'qui', 'officia',
    'deserunt', 'mollit', 'anim', 'id', 'est', 'laborum', 'curabitur', 'pretium',
    'tincidunt', 'lacus', 'vel', 'faucibus', 'viverra', 'tellus', 'in', 'hac',
  ];
  
  const result: string[] = [];
  for (let i = 0; i < length; i++) {
    result.push(randomElement(words));
  }
  return result.join(' ');
}

export interface PostData {
  title: string;
  body: string;
  userId: number;
}

export function generatePost(userId?: number): PostData {
  return {
    title: `${generateLorem(randomInt(3, 8))} - ${randomString(8)}`,
    body: generateLorem(randomInt(20, 50)),
    userId: userId ?? randomInt(1, 10),
  };
}

export interface UserData {
  name: string;
  username: string;
  email: string;
}

export function generateUser(): UserData {
  const firstNames = ['John', 'Jane', 'Michael', 'Sarah', 'David', 'Emily', 'Robert', 'Lisa'];
  const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis'];
  
  return {
    name: `${randomElement(firstNames)} ${randomElement(lastNames)}`,
    username: `${randomElement(firstNames).toLowerCase()}${randomInt(1, 99)}`,
    email: `${randomElement(firstNames).toLowerCase()}${randomInt(1, 99)}@example.com`,
  };
}
