/**
 * Validador mínimo de JSON Schema para los esquemas de `content/` (sin dependencias: ADR-001).
 *
 * Soporta sólo lo que usan los esquemas actuales: `type` (object, string, number, integer, boolean,
 * array), `required`, `properties`, `additionalProperties: false`, `items`, `minLength`, `minimum`,
 * `maximum` y `enum`. Si un esquema usa otra palabra clave, falla en vez de ignorarla.
 */

export interface SchemaLite {
  readonly type?: 'object' | 'string' | 'number' | 'integer' | 'boolean' | 'array';
  readonly required?: readonly string[];
  readonly properties?: Readonly<Record<string, SchemaLite>>;
  readonly additionalProperties?: boolean;
  readonly items?: SchemaLite;
  readonly minLength?: number;
  readonly minimum?: number;
  readonly maximum?: number;
  readonly enum?: readonly unknown[];
}

const SUPPORTED = new Set([
  '$schema',
  '$id',
  'title',
  'description',
  'type',
  'required',
  'properties',
  'additionalProperties',
  'items',
  'minLength',
  'minimum',
  'maximum',
  'enum',
]);

function typeOf(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (typeof value === 'number') return Number.isInteger(value) ? 'integer' : 'number';
  return typeof value;
}

export function validateSchemaLite(value: unknown, schema: unknown, path = '$'): string[] {
  if (typeof schema !== 'object' || schema === null) return [`${path}: esquema no válido`];
  const unsupported = Object.keys(schema).filter((k) => !SUPPORTED.has(k));
  if (unsupported.length > 0) return [`${path}: palabras clave no soportadas: ${unsupported.join(', ')}`];
  const s = schema as SchemaLite;
  const errors: string[] = [];
  const actual = typeOf(value);

  if (s.type) {
    const ok = s.type === 'number' ? actual === 'number' || actual === 'integer' : actual === s.type;
    if (!ok) return [`${path}: se esperaba ${s.type} y es ${actual}`];
  }
  if (s.enum && !s.enum.includes(value)) errors.push(`${path}: valor fuera de enum`);
  if (typeof value === 'string' && s.minLength !== undefined && value.length < s.minLength) {
    errors.push(`${path}: longitud menor que ${s.minLength}`);
  }
  if (typeof value === 'number') {
    if (s.minimum !== undefined && value < s.minimum) errors.push(`${path}: menor que ${s.minimum}`);
    if (s.maximum !== undefined && value > s.maximum) errors.push(`${path}: mayor que ${s.maximum}`);
  }
  if (Array.isArray(value) && s.items) {
    value.forEach((item, i) => errors.push(...validateSchemaLite(item, s.items, `${path}[${i}]`)));
  }
  if (actual === 'object') {
    const obj = value as Record<string, unknown>;
    for (const key of s.required ?? []) {
      if (!(key in obj)) errors.push(`${path}: falta la clave obligatoria '${key}'`);
    }
    for (const [key, child] of Object.entries(obj)) {
      const childSchema = s.properties?.[key];
      if (childSchema) errors.push(...validateSchemaLite(child, childSchema, `${path}.${key}`));
      else if (s.additionalProperties === false) errors.push(`${path}: clave no permitida '${key}'`);
    }
  }
  return errors;
}
