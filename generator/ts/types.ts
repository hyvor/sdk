import { OpenAPIV3 } from 'openapi-types';
import { refName } from '../schema.ts';
import { TsFile } from './write.ts';

type Schema = OpenAPIV3.SchemaObject | OpenAPIV3.ReferenceObject;

// schema name => where its DTO is exported from
export type DtoImportMap = Record<string, { modulePath: string, exportName: string }>;

export function resolveSchemaType(schema: Schema, file: TsFile, dtoImports: DtoImportMap): string {
    const nullable = !('$ref' in schema) && schema.nullable === true;
    const base = resolveBaseType(schema, file, dtoImports);
    return nullable ? `${base} | null` : base;
}

function resolveBaseType(schema: Schema, file: TsFile, dtoImports: DtoImportMap): string {
    if ('$ref' in schema) {
        return resolveRef(schema.$ref, file, dtoImports);
    }

    if (schema.enum) {
        return schema.enum.map(value => (typeof value === 'string' ? `'${value}'` : String(value))).join(' | ');
    }

    if (schema.oneOf && schema.oneOf.length > 0) {
        // a single-member oneOf is how the spec writes a nullable $ref
        if (schema.oneOf.length === 1) {
            return resolveBaseType(schema.oneOf[0], file, dtoImports);
        }

        const parts = schema.oneOf.map(member => resolveBaseType(member, file, dtoImports));
        return Array.from(new Set(parts)).join(' | ');
    }

    switch (schema.type) {
        case 'integer':
        case 'number':
            return 'number';
        case 'string':
            return 'string';
        case 'boolean':
            return 'boolean';
        case 'array': {
            const items = schema.items as Schema;
            const itemType = resolveSchemaType(items, file, dtoImports);
            return wrapArrayItem(itemType) + '[]';
        }
        case 'object':
        default: {
            if (schema.additionalProperties && typeof schema.additionalProperties === 'object') {
                const valueType = resolveSchemaType(schema.additionalProperties as Schema, file, dtoImports);
                return `Record<string, ${valueType}>`;
            }

            return 'Record<string, unknown>';
        }
    }
}

// ex: "(Foo | null)[]", not "Foo | null[]"
function wrapArrayItem(type: string): string {
    return type.includes('|') ? `(${type})` : type;
}

function resolveRef(ref: string, file: TsFile, dtoImports: DtoImportMap): string {
    const name = refName(ref);
    const target = dtoImports[name];

    if (!target) {
        throw new Error(`Unknown $ref: ${ref}`);
    }

    return file.use(target, 'type');
}
