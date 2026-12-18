import { OpenAPIV3 } from 'openapi-types';
import { isEnumSchema, isFileSchema, refName } from '../schema.ts';
import { CORE_IMPORT, GoFile } from './write.ts';

type Schema = OpenAPIV3.SchemaObject | OpenAPIV3.ReferenceObject;

// schema name => Go type name
export type DtoNames = Record<string, string>;

// inline enum schema => the Go type it's generated as
export type InlineEnums = Map<OpenAPIV3.SchemaObject, string>;

export interface TypeContext {
    names: DtoNames;
    inlineEnums: InlineEnums;
}

// Responses use core.Map and core.List, which also decode PHP's other forms
// (`[]` for an empty map, an object for a list). Requests use plain maps and
// slices, and Opt for optional fields.
export type TypeMode = 'response' | 'request';

// slices, maps and `any` can already be nil
export function isPointerable(type: string): boolean {
    return !(
        type.startsWith('[]')
        || type.startsWith('map[')
        || type.startsWith('core.Map[')
        || type.startsWith('core.List[')
        || type.startsWith('core.Opt[')
        || type === 'any'
        || type.startsWith('*')
    );
}

export function optType(type: string, file: GoFile): string {
    return `${file.use(CORE_IMPORT)}.Opt[${type}]`;
}

export function isInlineEnum(schema: Schema): schema is OpenAPIV3.SchemaObject {
    return !('$ref' in schema) && isEnumSchema(schema);
}

export function resolveSchemaType(schema: Schema, file: GoFile, context: TypeContext, mode: TypeMode): string {
    const nullable = !('$ref' in schema) && schema.nullable === true;
    const base = resolveBaseType(schema, file, context, mode);

    if (!nullable || !isPointerable(base)) {
        return base;
    }
    return mode === 'request' ? optType(base, file) : `*${base}`;
}

function resolveBaseType(schema: Schema, file: GoFile, context: TypeContext, mode: TypeMode): string {
    if ('$ref' in schema) {
        const name = refName(schema.$ref);
        const goName = context.names[name];
        if (!goName) {
            throw new Error(`Unknown $ref: ${schema.$ref}`);
        }
        return goName;
    }

    const inlineEnum = context.inlineEnums.get(schema);
    if (inlineEnum) {
        return inlineEnum;
    }

    // a single-member oneOf is how the spec writes a nullable $ref
    for (const union of [schema.oneOf, schema.allOf]) {
        if (union && union.length === 1) {
            return resolveBaseType(union[0], file, context, mode);
        }
    }

    const variants = schema.oneOf ?? schema.anyOf;
    if (variants && variants.length > 1) {
        return resolveUnion(variants, file, context, mode);
    }

    if (isFileSchema(schema)) {
        return `${file.use(CORE_IMPORT)}.UploadedFile`;
    }

    switch (schema.type) {
        case 'integer':
            return 'int';
        case 'number':
            return 'float64';
        case 'string':
            return 'string';
        case 'boolean':
            return 'bool';
        case 'array': {
            const items = schema.items as Schema | undefined;
            return `[]${items ? resolveSchemaType(items, file, context, mode) : 'any'}`;
        }
        case 'object':
        default: {
            if (schema.type === undefined && !schema.properties && !schema.additionalProperties) {
                return 'any';
            }

            const additional = schema.additionalProperties;
            const valueType = additional && typeof additional === 'object'
                ? resolveSchemaType(additional as Schema, file, context, mode)
                : 'any';

            if (mode === 'response') {
                return `${file.use(CORE_IMPORT)}.Map[${valueType}]`;
            }
            return `map[string]${valueType}`;
        }
    }
}

function flattenVariants(variants: Schema[]): Schema[] {
    return variants.flatMap(variant => {
        if ('$ref' in variant) return [variant];
        const nested = variant.oneOf ?? variant.anyOf;
        return nested && nested.length > 1 ? flattenVariants(nested) : [variant];
    });
}

function isArraySchema(schema: Schema): schema is OpenAPIV3.ArraySchemaObject {
    return !('$ref' in schema) && schema.type === 'array';
}

function isMapSchema(schema: Schema): schema is OpenAPIV3.NonArraySchemaObject {
    return !('$ref' in schema) && schema.type === 'object'
        && !!schema.additionalProperties && !schema.properties;
}

function isObjectSchema(schema: Schema): boolean {
    return '$ref' in schema || schema.type === 'object' || !!schema.properties;
}

// Go has no union types, so a oneOf picks one variant. "A list or a map of
// the same items" is a PHP array, so it's a list. Otherwise a list wins over
// an object, and an object over a scalar.
function resolveUnion(unionVariants: Schema[], file: GoFile, context: TypeContext, mode: TypeMode): string {
    const variants = flattenVariants(unionVariants);

    if (variants.length === 2) {
        const array = variants.find(isArraySchema);
        const map = variants.find(isMapSchema);

        if (array && map && array.items) {
            const itemType = resolveSchemaType(array.items as Schema, file, context, mode);
            const valueType = resolveSchemaType(map.additionalProperties as Schema, file, context, mode);

            if (itemType === valueType) {
                return mode === 'response' ? `${file.use(CORE_IMPORT)}.List[${itemType}]` : `[]${itemType}`;
            }
        }
    }

    const preferred = variants.find(isArraySchema) ?? variants.find(isObjectSchema);

    return preferred ? resolveBaseType(preferred, file, context, mode) : 'any';
}
