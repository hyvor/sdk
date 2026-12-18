import { OpenAPIV3 } from 'openapi-types';
import { refName } from '../schema.ts';

type Schema = OpenAPIV3.SchemaObject | OpenAPIV3.ReferenceObject;

// The lines of a phpdoc `array{...}` shape for a request input. A $ref is
// written out inline, since request inputs are arrays, not classes.
export function renderRequestArrayShapeLines(
    schema: OpenAPIV3.SchemaObject,
    schemaRegistry: Record<string, OpenAPIV3.SchemaObject>,
): string[] {
    const required = new Set(schema.required ?? []);

    return Object.entries(schema.properties ?? {}).map(([propName, propSchema]) => {
        const optional = !required.has(propName);
        const type = resolvePropType(propSchema as Schema, schemaRegistry);
        return `${propName}${optional ? '?' : ''}: ${type},`;
    });
}

export function resolvePropType(schema: Schema, schemaRegistry: Record<string, OpenAPIV3.SchemaObject>): string {
    if ('$ref' in schema) {
        const name = refName(schema.$ref);
        const target = schemaRegistry[name];

        if (!target) {
            throw new Error(`Unknown $ref in request schema: "${name}".`);
        }

        if (target.properties) {
            return `array{${renderRequestArrayShapeLines(target, schemaRegistry).join(' ').slice(0, -1)}}`;
        }

        if (target.type !== 'string' || !Array.isArray(target.enum)) {
            throw new Error(`Unsupported $ref "${name}" in a request array-shape (expected an enum or object schema).`);
        }

        return resolvePropType(target, schemaRegistry);
    }

    if (schema.enum) {
        const literal = schema.enum.map(value => (typeof value === 'string' ? `'${value}'` : String(value))).join('|');
        return schema.nullable ? `${literal}|null` : literal;
    }

    if (schema.oneOf) {
        const joined = schema.oneOf.map(member => resolvePropType(member as Schema, schemaRegistry)).join('|');
        return schema.nullable ? `${joined}|null` : joined;
    }

    if (!schema.type) {
        return 'mixed';
    }

    switch (schema.type) {
        case 'integer':
            return schema.nullable ? 'int|null' : 'int';
        case 'number':
            return schema.nullable ? 'float|null' : 'float';
        case 'string':
            return schema.nullable ? 'string|null' : 'string';
        case 'boolean':
            return schema.nullable ? 'bool|null' : 'bool';
        case 'array': {
            const itemType = resolvePropType(schema.items as Schema, schemaRegistry);
            const list = `list<${itemType}>`;
            return schema.nullable ? `${list}|null` : list;
        }
        case 'object':
        default: {
            if (schema.additionalProperties && typeof schema.additionalProperties === 'object') {
                const valueType = resolvePropType(schema.additionalProperties as Schema, schemaRegistry);
                const map = `array<string, ${valueType}>`;
                return schema.nullable ? `${map}|null` : map;
            }

            return schema.nullable ? 'array<string, mixed>|null' : 'array<string, mixed>';
        }
    }
}
