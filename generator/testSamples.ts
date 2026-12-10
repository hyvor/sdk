import { OpenAPIV3 } from 'openapi-types';
import { Endpoint, isFileSchema, ProductConfig, queryParamsSchema, refName, resourceIdParam } from './schema.ts';

export type Sample =
    | { kind: 'object', entries: [string, Sample][] }
    | { kind: 'string' }
    | { kind: 'number' }
    | { kind: 'boolean' }
    | { kind: 'list' }
    | { kind: 'enum', value: string, schemaName: string | null }
    | { kind: 'file' };

export const SAMPLE_ID = 5;
export const SAMPLE_STRING = 'x';
export const SAMPLE_PATH_STRING = 'a b@c';

export function sampleResourceId(config: ProductConfig): string {
    return resourceIdParam(config).stringOnly ? `'${SAMPLE_STRING}'` : String(SAMPLE_ID);
}

export function sampleFor(schema: OpenAPIV3.SchemaObject | OpenAPIV3.ReferenceObject, registry: Record<string, OpenAPIV3.SchemaObject>): Sample {
    let schemaName: string | null = null;
    if ('$ref' in schema) {
        schemaName = refName(schema.$ref);
        schema = registry[schemaName];
        if (!schema) {
            throw new Error(`Unknown $ref in a test sample: "${schemaName}".`);
        }
    }

    if (schema.oneOf?.length || schema.anyOf?.length) {
        return sampleFor((schema.oneOf ?? schema.anyOf)![0], registry);
    }

    if (schema.enum) {
        const value = schema.enum.find(item => item !== null);
        return { kind: 'enum', value: String(value), schemaName };
    }

    if (isFileSchema(schema)) {
        return { kind: 'file' };
    }

    switch (schema.type) {
        case 'string':
            return { kind: 'string' };
        case 'integer':
        case 'number':
            return { kind: 'number' };
        case 'boolean':
            return { kind: 'boolean' };
        case 'array':
            return { kind: 'list' };
        default: {
            const required = new Set(schema.required ?? []);
            const entries = Object.entries(schema.properties ?? {})
                .filter(([name]) => required.has(name))
                .map(([name, propSchema]): [string, Sample] => [name, sampleFor(propSchema, registry)]);
            return { kind: 'object', entries };
        }
    }
}

export function requiredQuerySample(endpoint: Endpoint, registry: Record<string, OpenAPIV3.SchemaObject>): Sample | null {
    const required = endpoint.queryParams.filter(param => param.required);
    return required.length > 0 ? sampleFor(queryParamsSchema(required), registry) : null;
}

export function sampledPath(endpoint: Endpoint, registry: Record<string, OpenAPIV3.SchemaObject>): string {
    const paramsByName = new Map(endpoint.pathParams.map(param => [param.name, param]));
    const path = endpoint.suffix.replace(/\{(\w+)\}/g, (_, name: string) => (
        paramsByName.get(name)?.phpType === 'int' ? String(SAMPLE_ID) : encodeURIComponent(SAMPLE_PATH_STRING)
    ));

    const query = requiredQuerySample(endpoint, registry);
    if (!query || query.kind !== 'object') {
        return path;
    }

    const pairs = query.entries.map(([name, value]) => `${encodeURIComponent(name)}=${encodeURIComponent(scalarValue(value))}`);
    return `${path}?${pairs.join('&')}`;
}

function scalarValue(sample: Sample): string {
    switch (sample.kind) {
        case 'enum':
            return sample.value;
        case 'number':
            return '1';
        case 'boolean':
            return 'true';
        default:
            return SAMPLE_STRING;
    }
}
