import fs from 'fs';
import { OpenAPIV3 } from 'openapi-types';
import { pascalCase } from './helpers.ts';

/**
 * How resource endpoints know which resource to act on:
 *  - 'path': the ID is in the URL (Talk: `/{websiteId}/domains`, Blogs: `/{subdomain}/posts`).
 *  - 'header': the ID is sent in a header (Post: `X-Newsletter-Id`).
 *  - 'key': the API key identifies the resource, so no ID is taken (Relay).
 */
export type ProductConfig =
    | { resourceName: string, scope: 'path', pathPrefix: string, pathParam?: string, idType?: 'int' | 'string' }
    | { resourceName: string, scope: 'header', headerName: string }
    | { resourceName: string, scope: 'key', headerName: string };

export const PRODUCT_CONFIG = {
    talk: {
        resourceName: 'website',
        scope: 'path',
        pathPrefix: '/api/console/v1',
    },
    post: {
        resourceName: 'newsletter',
        scope: 'header',
        headerName: 'X-Newsletter-Id',
    },
    relay: {
        resourceName: 'project',
        scope: 'key',
        headerName: 'X-Project-Id',
    },
    blogs: {
        resourceName: 'blog',
        scope: 'path',
        pathPrefix: '/api/console/v0/blog',
        pathParam: 'subdomain',
        idType: 'string',
    },
} satisfies Record<string, ProductConfig>;

export type Product = keyof typeof PRODUCT_CONFIG;

export interface ResourceIdParam {
    name: string,
    stringOnly: boolean,
    description: string,
}

/** null for a 'key' product, which takes no ID. */
export function resourceIdParam(config: Exclude<ProductConfig, { scope: 'key' }>): ResourceIdParam;
export function resourceIdParam(config: ProductConfig): ResourceIdParam | null;
export function resourceIdParam(config: ProductConfig): ResourceIdParam | null {
    if (config.scope === 'key') {
        return null;
    }

    if (config.scope === 'path' && config.pathParam) {
        return {
            name: config.pathParam,
            stringOnly: config.idType === 'string',
            description: `The ${config.resourceName}'s ${config.pathParam}.`,
        };
    }

    return {
        name: `${config.resourceName}Id`,
        stringOnly: false,
        description: `The ${config.resourceName}'s ID.`,
    };
}

export interface ProcessedSchema {
    endpoints: {
        org: EndpointsGroup[],
        resource: EndpointsGroup[]
    },
    // the group named after the resource (ex: "website"), whose endpoints go on the resource client itself
    selfGroupName: string,
    requests: Record<string, OpenAPIV3.SchemaObject>,
    // also holds enums, and inline responses under a made-up name
    responses: Record<string, OpenAPIV3.SchemaObject>
}

export interface EndpointsGroup {
    name: string, // from the `group:{name}` tag
    endpoints: Endpoint[],
}

export interface PathParam {
    name: string,
    type: 'int' | 'float' | 'bool' | 'string',
}

export interface QueryParam {
    name: string, // without the `[]` of a list param
    schema: OpenAPIV3.SchemaObject,
    required: boolean,
}

export interface Endpoint {
    httpMethod: string,
    methodName: string, // from the `method:{name}` tag
    summary: string | null,
    description: string | null,
    path: string,
    // the path after the resource ID for 'path' products (ex: "/domains"), the full path otherwise
    suffix: string,
    pathParams: PathParam[], // not including the resource ID
    queryParams: QueryParam[],
    requestSchemaName: string | null,
    multipartSchema: OpenAPIV3.SchemaObject | null, // `format: binary` fields are files
    idempotent: boolean, // from the `idempotency-supported` tag
    response: {
        shape: 'object' | 'list' | 'raw' | 'void',
        className: string | null, // only for 'object' and 'list'
    },
}

const HTTP_METHODS = ['get', 'put', 'post', 'delete', 'patch'] as const;

const TAG_ORG_ENDPOINT = 'org-endpoint';
const TAG_IDEMPOTENCY_SUPPORTED = 'idempotency-supported';
const TAG_PREFIX_GROUP = 'group:';
const TAG_PREFIX_METHOD = 'method:';

export function refName(ref: string): string {
    const parts = ref.split('/');
    return parts[parts.length - 1];
}

// a DTO name that would be a PHP or TS keyword without "Object" (ex: "List") keeps the suffix
const RESERVED_WORDS = new Set([
    'abstract', 'and', 'array', 'as', 'break', 'callable', 'case', 'catch', 'class', 'clone', 'const', 'continue',
    'declare', 'default', 'die', 'do', 'echo', 'else', 'elseif', 'empty', 'enddeclare', 'endfor', 'endforeach',
    'endif', 'endswitch', 'endwhile', 'enum', 'eval', 'exit', 'extends', 'final', 'finally', 'fn', 'for', 'foreach',
    'function', 'global', 'goto', 'if', 'implements', 'include', 'include_once', 'instanceof', 'insteadof',
    'interface', 'isset', 'list', 'match', 'namespace', 'new', 'or', 'print', 'private', 'protected', 'public',
    'readonly', 'require', 'require_once', 'return', 'static', 'switch', 'throw', 'trait', 'try', 'unset', 'use',
    'var', 'while', 'xor', 'yield', 'int', 'float', 'bool', 'string', 'true', 'false', 'null', 'void', 'iterable',
    'object', 'mixed', 'never', 'self', 'parent', 'await', 'debugger', 'delete', 'export', 'import', 'in', 'let',
    'package', 'super', 'this', 'typeof', 'with',
]);

/** Drops the "Object" suffix of response schemas, ex: `WebsiteObject` => `Website`. */
export function dtoClassName(schemaName: string): string {
    if (!schemaName.endsWith('Object')) {
        return schemaName;
    }

    const stripped = schemaName.slice(0, -'Object'.length);
    return RESERVED_WORDS.has(stripped.toLowerCase()) ? schemaName : stripped;
}

export function isEnumSchema(schema: OpenAPIV3.SchemaObject): boolean {
    return schema.type === 'string' && Array.isArray(schema.enum);
}

function extractTag(tags: string[], prefix: string): string | null {
    const tag = tags.find(t => t.startsWith(prefix));
    return tag ? tag.slice(prefix.length) : null;
}

function describe(httpMethod: string, path: string): string {
    return `${httpMethod.toUpperCase()} ${path}`;
}

function resolveMultipartSchema(operation: OpenAPIV3.OperationObject): OpenAPIV3.SchemaObject | null {
    const requestBody = operation.requestBody as OpenAPIV3.RequestBodyObject | undefined;
    return (requestBody?.content?.['multipart/form-data']?.schema as OpenAPIV3.SchemaObject | undefined) ?? null;
}

export function isFileSchema(schema: OpenAPIV3.SchemaObject): boolean {
    return schema.type === 'string' && schema.format === 'binary';
}

function resolveRequestSchemaName(operation: OpenAPIV3.OperationObject, path: string, httpMethod: string): string | null {
    const requestBody = operation.requestBody as OpenAPIV3.RequestBodyObject | undefined;
    const schema = requestBody?.content?.['application/json']?.schema as
        | OpenAPIV3.SchemaObject
        | OpenAPIV3.ReferenceObject
        | undefined;

    if (!schema) {
        return null;
    }

    if (!('$ref' in schema)) {
        throw new Error(`${describe(httpMethod, path)}: request body schema must be a $ref to a named schema.`);
    }

    const name = refName(schema.$ref);
    if (!name.endsWith('Input')) {
        throw new Error(`${describe(httpMethod, path)}: request body schema "${name}" must end with "Input" (spec bug).`);
    }

    return name;
}

// `{"type":"object"}` with nothing else is how the spec says "empty body"
function isMeaningfulSchema(schema: OpenAPIV3.SchemaObject): boolean {
    if (schema.properties && Object.keys(schema.properties).length > 0) return true;
    if (schema.type === 'array' && schema.items) return true;
    if (schema.oneOf || schema.anyOf || schema.allOf) return true;
    return schema.type !== undefined && schema.type !== 'object';
}

// Uses the first response with a JSON schema. An inline object is given a
// made-up name so it's generated like any other DTO, and anything else with
// content is returned untyped.
function resolveResponse(
    operation: OpenAPIV3.OperationObject,
    path: string,
    httpMethod: string,
    syntheticName: string,
    inlineResponses: Record<string, OpenAPIV3.SchemaObject>,
): Endpoint['response'] {
    const responses = operation.responses ?? {};
    const codes = Object.keys(responses).sort();

    for (const code of codes) {
        const responseObject = responses[code] as OpenAPIV3.ResponseObject;
        const schema = responseObject.content?.['application/json']?.schema as
            | OpenAPIV3.SchemaObject
            | OpenAPIV3.ReferenceObject
            | undefined;

        if (!schema) continue;

        if ('$ref' in schema) {
            const name = refName(schema.$ref);
            assertObjectSuffix(name, path, httpMethod);
            return { shape: 'object', className: name };
        }

        if (schema.type === 'array' && schema.items && '$ref' in schema.items) {
            const name = refName(schema.items.$ref);
            assertObjectSuffix(name, path, httpMethod);
            return { shape: 'list', className: name };
        }

        if (schema.properties && Object.keys(schema.properties).length > 0) {
            inlineResponses[syntheticName] = schema;
            return { shape: 'object', className: syntheticName };
        }

        if (isMeaningfulSchema(schema)) {
            return { shape: 'raw', className: null };
        }
    }

    return { shape: 'void', className: null };
}

function assertObjectSuffix(name: string, path: string, httpMethod: string): void {
    if (!name.endsWith('Object')) {
        throw new Error(`${describe(httpMethod, path)}: response schema "${name}" must end with "Object" (spec bug).`);
    }
}

function mapPathParamScalarType(schema: OpenAPIV3.SchemaObject): PathParam['type'] {
    switch (schema.type) {
        case 'integer':
            return 'int';
        case 'number':
            return 'float';
        case 'boolean':
            return 'bool';
        case 'string':
        default:
            return 'string';
    }
}

export function queryParamsSchema(queryParams: QueryParam[]): OpenAPIV3.SchemaObject {
    return {
        type: 'object',
        properties: Object.fromEntries(queryParams.map(param => [param.name, param.schema])),
        required: queryParams.filter(param => param.required).map(param => param.name),
    };
}

function extractQueryParams(operation: OpenAPIV3.OperationObject): QueryParam[] {
    return (operation.parameters ?? [])
        .filter((param): param is OpenAPIV3.ParameterObject => !('$ref' in param) && param.in === 'query')
        .map(param => ({
            name: param.name.replace(/\[\]$/, ''),
            schema: (param.schema ?? {}) as OpenAPIV3.SchemaObject,
            required: param.required === true,
        }));
}

// the spec types every path param as a string, but "id" is always numeric
function extractPathParams(operation: OpenAPIV3.OperationObject, excludeName: string | null): PathParam[] {
    const params = (operation.parameters ?? []) as OpenAPIV3.ParameterObject[];

    return params
        .filter(param => param.in === 'path' && param.name !== excludeName)
        .map(param => ({
            name: param.name,
            type: param.name === 'id' ? 'int' : mapPathParamScalarType((param.schema as OpenAPIV3.SchemaObject) ?? {}),
        }));
}

export function computeEndpointGroups(
    schema: OpenAPIV3.Document,
    config: ProductConfig,
): {
    org: EndpointsGroup[],
    resource: EndpointsGroup[],
    inlineResponses: Record<string, OpenAPIV3.SchemaObject>,
} {

    const orgGroups = new Map<string, EndpointsGroup>();
    const resourceGroups = new Map<string, EndpointsGroup>();
    const inlineResponses: Record<string, OpenAPIV3.SchemaObject> = {};
    const resourceParamName = config.scope === 'path' ? (config.pathParam ?? `${config.resourceName}Id`) : null;
    const placeholder = resourceParamName ? `{${resourceParamName}}` : null;

    for (const [path, pathItem] of Object.entries(schema.paths ?? {})) {
        if (!pathItem) continue;

        for (const httpMethod of HTTP_METHODS) {
            const operation = (pathItem as OpenAPIV3.PathItemObject)[httpMethod];
            if (!operation) continue;

            const tags = operation.tags ?? [];
            const isOrgEndpoint = tags.includes(TAG_ORG_ENDPOINT);

            const groupName = extractTag(tags, TAG_PREFIX_GROUP);
            if (!groupName) {
                throw new Error(`${describe(httpMethod, path)}: missing a "group:{name}" tag.`);
            }

            const methodName = extractTag(tags, TAG_PREFIX_METHOD);
            if (!methodName) {
                throw new Error(`${describe(httpMethod, path)}: missing a "method:{name}" tag.`);
            }

            const groups = isOrgEndpoint ? orgGroups : resourceGroups;
            if (!groups.has(groupName)) {
                groups.set(groupName, { name: groupName, endpoints: [] });
            }

            if (!isOrgEndpoint && placeholder && !path.includes(placeholder)) {
                throw new Error(`${describe(httpMethod, path)}: a resource-level endpoint must contain "${placeholder}" (or is it missing the "${TAG_ORG_ENDPOINT}" tag?).`);
            }

            const suffix = isOrgEndpoint || !placeholder
                ? path
                : path.slice(path.indexOf(placeholder) + placeholder.length);

            const syntheticResponseName = `${pascalCase(groupName)}${pascalCase(methodName)}ResponseObject`;

            groups.get(groupName)!.endpoints.push({
                httpMethod: httpMethod.toUpperCase(),
                methodName,
                summary: operation.summary ?? null,
                description: operation.description ?? null,
                path,
                suffix,
                pathParams: extractPathParams(operation, resourceParamName),
                queryParams: extractQueryParams(operation),
                requestSchemaName: resolveRequestSchemaName(operation, path, httpMethod),
                multipartSchema: resolveMultipartSchema(operation),
                idempotent: tags.includes(TAG_IDEMPOTENCY_SUPPORTED),
                response: resolveResponse(operation, path, httpMethod, syntheticResponseName, inlineResponses),
            });
        }
    }

    return {
        org: Array.from(orgGroups.values()),
        resource: Array.from(resourceGroups.values()),
        inlineResponses,
    };
}

function isNullSchema(schema: OpenAPIV3.SchemaObject | OpenAPIV3.ReferenceObject): boolean {
    return !('$ref' in schema) && Array.isArray(schema.enum) && schema.enum.length === 1 && schema.enum[0] === null;
}

function normalizeNullUnions(node: unknown): void {
    if (Array.isArray(node)) {
        node.forEach(normalizeNullUnions);
        return;
    }
    if (!node || typeof node !== 'object') {
        return;
    }

    const schema = node as OpenAPIV3.SchemaObject;
    if (schema.oneOf?.some(isNullSchema)) {
        schema.oneOf = schema.oneOf.filter(variant => !isNullSchema(variant));
        schema.nullable = true;
    }

    Object.values(node).forEach(normalizeNullUnions);
}

export function processSchema(schema: OpenAPIV3.Document, product: Product): ProcessedSchema {
    normalizeNullUnions(schema);

    const config = PRODUCT_CONFIG[product];
    const { org, resource, inlineResponses } = computeEndpointGroups(schema, config);

    const requests: Record<string, OpenAPIV3.SchemaObject> = {};
    const responses: Record<string, OpenAPIV3.SchemaObject> = {};

    for (const [name, componentSchema] of Object.entries(schema.components?.schemas ?? {})) {
        if ('$ref' in componentSchema) continue;

        if (name.endsWith('Input')) {
            requests[name] = componentSchema;
        } else {
            responses[name] = componentSchema;
        }
    }

    for (const [name, inlineSchema] of Object.entries(inlineResponses)) {
        if (responses[name]) {
            throw new Error(`Synthesized response schema name "${name}" collides with an existing component schema.`);
        }
        responses[name] = inlineSchema;
    }

    return {
        endpoints: { org, resource },
        selfGroupName: config.resourceName,
        requests,
        responses,
    };
}

export function getSchemas(): Record<Product, ProcessedSchema> {
    const schemas = {} as Record<Product, ProcessedSchema>;
    const files = fs.readdirSync('../openapi');

    for (const file of files) {
        if (!file.endsWith('.json')) continue;

        const product = file.replace('.json', '') as Product;
        const schema = JSON.parse(fs.readFileSync(`../openapi/${file}`, 'utf-8')) as OpenAPIV3.Document;
        schemas[product] = processSchema(schema, product);
    }

    return schemas;
}
