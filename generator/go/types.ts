import { OpenAPIV3 } from 'openapi-types';
import { isFileSchema } from '../schema.ts';
import { CORE_IMPORT, GoFile } from './write.ts';

type Schema = OpenAPIV3.SchemaObject | OpenAPIV3.ReferenceObject;

/** schema name (as in a `$ref`) => Go type name */
export type DtoNames = Record<string, string>;

/**
 * An inline string-enum property schema (ex: `role: {enum: ["mod", "admin"]}`)
 * => the Go type name it's hoisted to (ex: `CreateModInputRole`). Keyed by
 * the schema object itself, since an inline schema has no name of its own.
 */
export type InlineEnums = Map<OpenAPIV3.SchemaObject, string>;

export interface TypeContext {
    names: DtoNames;
    inlineEnums: InlineEnums;
}

/**
 * Whether the type is generated for a response DTO or a request Input DTO.
 * They differ only in how the API's PHP serialization quirks are tolerated
 * when decoding: responses use `core.Map[V]` (an empty object may arrive as
 * `[]`) and `core.List[T]` (a list may arrive as a keyed object), requests
 * a plain `map[string]V` / `[]T`.
 */
export type TypeMode = 'response' | 'request';

/** Slices, maps and `any` already have a nil state - never wrapped in a pointer or Opt. */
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
    return !('$ref' in schema) && schema.type === 'string' && Array.isArray(schema.enum);
}

// a nullable response field is a pointer, a nullable request field an Opt
// (which, unlike a nil pointer, can send null).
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
        const name = schema.$ref.split('/').pop()!;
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

    // a single-member oneOf/allOf is how the spec expresses "nullable ref"
    // (nullability is handled by the caller): unwrap to the one member.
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

/** Nested multi-member oneOf/anyOf variants, flattened into one list. */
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

// a free-form map (`additionalProperties`, no fixed `properties`)
function isMapSchema(schema: Schema): schema is OpenAPIV3.NonArraySchemaObject {
    return !('$ref' in schema) && schema.type === 'object'
        && !!schema.additionalProperties && !schema.properties;
}

function isObjectSchema(schema: Schema): boolean {
    return '$ref' in schema || schema.type === 'object' || !!schema.properties;
}

/**
 * Go has no union types, so a real (multi-member) oneOf/anyOf resolves to
 * one of its variants:
 *
 * - "a list, or a map of the same items" is how the spec documents a PHP
 *   array, which serializes as a JSON object when its keys aren't
 *   sequential: it's a list. Responses use `core.List[T]`, which decodes
 *   either form; requests a plain `[]T` (a JSON array is always accepted).
 * - otherwise, the richest variant wins (as sdk.md prefers the object type
 *   over a scalar, ex: an address object over a plain email string): a list
 *   over an object (it's the more general form, ex: several recipients vs
 *   one), an object over a scalar. Only a union of scalars has no better
 *   option than `any`.
 */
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
