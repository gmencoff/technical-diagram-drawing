export interface AuthoringDocument {
  objects: AuthoringObject[];
  connections?: AuthoringConnection[];
}

export interface AuthoringObject {
  type: string;
  id: string;
  [key: string]: unknown;
}

export interface AuthoringConnection {
  from: string;
  to: string;
}
