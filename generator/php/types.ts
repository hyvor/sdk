import { OpenAPIV3 } from 'openapi-types';
import { refName } from '../schema.ts';
import { PhpFile } from './write.ts';

export interface PhpType {
    hint: string;
    docType?: string; // when the hint isn't precise enough, ex: "Domain[]" for "array"
}

type Schema = OpenAPIV3.SchemaObject | OpenAPIV3.ReferenceObject;

// schema name => FQCN
export type DtoImportMap = Record<string, string>;

export function resolveSchemaType(schema: Schema, file: PhpFile, dtoImports: DtoImportMap): PhpType {
    const nullable = !('$ref' in schema) && schema.nullable === true;
    const base = resolveBaseType(schema, file, dtoImports);
    return applyNullable(base, nullable);
}

function resolveBaseType(schema: Schema, file: PhpFile, dtoImports: DtoImportMap): PhpType {
    if ('$ref' in schema) {
        return resolveRef(schema.$ref, file, dtoImports);
    }

    if (schema.oneOf && schema.oneOf.length > 0) {
        // a single-member oneOf is how the spec writes a nullable $ref
        if (schema.oneOf.length === 1) {
            return resolveBaseType(schema.oneOf[0], file, dtoImports);
        }

        const parts = schema.oneOf.map(member => resolveBaseType(member, file, dtoImports));

        // PHP rejects a repeated type in a union (ex: `array|array`), so the hint is deduped
        const hint = Array.from(new Set(parts.map(part => part.hint))).join('|');
        const docJoined = parts.map(part => part.docType ?? part.hint).join('|');

        return docJoined === hint ? { hint } : { hint, docType: docJoined };
    }

    switch (schema.type) {
        case 'integer':
            return { hint: 'int' };
        case 'number':
            return { hint: 'float' };
        case 'string':
            return { hint: 'string' };
        case 'boolean':
            return { hint: 'bool' };
        case 'array': {
            const items = schema.items as Schema;
            const itemType = resolveSchemaType(items, file, dtoImports);
            const itemDoc = itemType.docType ?? itemType.hint;
            return { hint: 'array', docType: `${itemDoc}[]` };
        }
        case 'object':
        default:
            return { hint: 'array', docType: 'array<string, mixed>' };
    }
}

function resolveRef(ref: string, file: PhpFile, dtoImports: DtoImportMap): PhpType {
    const name = refName(ref);
    const fqcn = dtoImports[name];

    if (!fqcn) {
        throw new Error(`Unknown $ref: ${ref}`);
    }

    return { hint: file.use(fqcn) };
}

function applyNullable(type: PhpType, nullable: boolean): PhpType {
    if (!nullable) {
        return type;
    }

    const docType = type.docType ? `${type.docType}|null` : undefined;

    if (type.hint.includes('|')) {
        return { hint: `${type.hint}|null`, docType };
    }

    return { hint: `?${type.hint}`, docType };
}
