import fs from 'fs';
import { OpenAPIV3 } from 'openapi-types';
import { pascalCase } from './helpers.ts';

/**
 * How a product's resource-level API scopes requests to one instance of its
 * resource (ex: one website, one newsletter):
 *  - 'path': the ID is a URL path segment (Talk: `/{websiteId}/domains`).
 *    The path placeholder is `{resourceName}Id` unless `pathParam` names
 *    another one (Blogs: `/{subdomain}/posts`), and the ID is an integer
 *    unless `idType` says otherwise (a Blogs subdomain is a string).
 *  - 'header': the ID travels in a request header instead, and every
 *    resource-scoped path is already complete on its own (Post:
 *    `/newsletter`, with `X-Newsletter-Id` set). With `idFromApiKey`, the
 *    resource is found from its API key, so no ID is taken (Relay:
 *    `project('api-key')`). With org-level auth, the header is set as a
 *    custom header instead.
 */
export type ProductConfig =
    | { resourceName: string, scope: 'path', pathPrefix: string, pathParam?: string, idType?: 'int' | 'string' }
    | { resourceName: string, scope: 'header', headerName: string, idFromApiKey?: boolean };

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
        scope: 'header',
        headerName: 'X-Project-Id',
        idFromApiKey: true,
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

export function isIdFromApiKey(config: ProductConfig): config is Extract<ProductConfig, { scope: 'header' }> & { idFromApiKey: true } {
    return config.scope === 'header' && config.idFromApiKey === true;
}

export function resourceIdParam(config: ProductConfig): { name: string, stringOnly: boolean, description: string } {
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
    // the resource group whose name matches the product's resourceName (ex:
    // "website"): its endpoints attach directly to the resource client
    // (WebsiteClient) instead of becoming a sub-resource class + property.
    selfGroupName: string,
    requests: Record<string, OpenAPIV3.SchemaObject>, // CreateWebsiteInput => schema
    // WebsiteObject => schema (also holds enum schemas, ex: UserRole) - plus
    // one synthesized entry per endpoint whose response is an inline object (`properties`)
    responses: Record<string, OpenAPIV3.SchemaObject>
}

export interface EndpointsGroup {
    name: string, // taken verbatim from the endpoint's `group:{name}` tag
    endpoints: Endpoint[],
}

export interface PathParam {
    name: string, // ex: "id", "email"
    phpType: string, // ex: "int", "string"
}

export interface QueryParam {
    name: string, // ex: "limit", or "extensions" for a spec "extensions[]" list
    schema: OpenAPIV3.SchemaObject,
    required: boolean,
}

export interface Endpoint {
    httpMethod: string, // GET, POST, ... - the actual HTTP verb sent on the wire
    methodName: string, // taken verbatim from the `method:{name}` tag - the generated PHP method's name
    summary: string | null, // the operation's OpenAPI `summary`, if any
    description: string | null, // the operation's OpenAPI `description`, if any
    path: string, // full path, ex: "/api/console/v1/{websiteId}/domains"
    suffix: string, // path used in generated code: for 'path'-scope products,
                     // relative to the resource ID (ex: "/domains"); for
                     // 'header'-scope products and org endpoints, the full
                     // path. May still contain other path params (ex:
                     // "/issues/{id}/send") - see `pathParams`.
    pathParams: PathParam[], // path params in `suffix` other than the
                              // resource-scoping ID, in order of appearance
    queryParams: QueryParam[],
    requestSchemaName: string | null, // ex: "CreateWebsiteInput"
    multipartSchema: OpenAPIV3.SchemaObject | null, // a `multipart/form-data` body's fields; `format: binary` ones are files
    response: {
        shape: 'object' | 'list' | 'raw' | 'void',
        className: string | null, // ex: "WebsiteObject", set only for 'object'/'list'
    },
}

const HTTP_METHODS = ['get', 'put', 'post', 'delete', 'patch'] as const;

const TAG_ORG_ENDPOINT = 'org-endpoint';
const TAG_PREFIX_GROUP = 'group:';
const TAG_PREFIX_METHOD = 'method:';

export function refName(ref: string): string {
    const parts = ref.split('/');
    return parts[parts.length - 1];
}

// PHP keywords: illegal as a class/enum name. A stripped DTO name landing on
// one (ex: "ListObject" => "List") keeps its "Object" suffix instead.
const PHP_RESERVED_WORDS = new Set([
    'abstract', 'and', 'array', 'as', 'break', 'callable', 'case', 'catch', 'class', 'clone', 'const', 'continue',
    'declare', 'default', 'die', 'do', 'echo', 'else', 'elseif', 'empty', 'enddeclare', 'endfor', 'endforeach',
    'endif', 'endswitch', 'endwhile', 'enum', 'eval', 'exit', 'extends', 'final', 'finally', 'fn', 'for', 'foreach',
    'function', 'global', 'goto', 'if', 'implements', 'include', 'include_once', 'instanceof', 'insteadof',
    'interface', 'isset', 'list', 'match', 'namespace', 'new', 'or', 'print', 'private', 'protected', 'public',
    'readonly', 'require', 'require_once', 'return', 'static', 'switch', 'throw', 'trait', 'try', 'unset', 'use',
    'var', 'while', 'xor', 'yield', 'int', 'float', 'bool', 'string', 'true', 'false', 'null', 'void', 'iterable',
    'object', 'mixed', 'never', 'self', 'parent',
]);

/**
 * The name a DTO class is generated under: the "Object" suffix (required on
 * every schema an operation returns directly, see {@link resolveResponse})
 * is dropped, ex: `WebsiteObject` => `Website`. Schemas that are only ever
 * embedded in another response, or are enums (ex: `AuthUser`, `UserRole`),
 * never carry the suffix in the first place and pass through unchanged.
 */
export function dtoClassName(schemaName: string): string {
    if (!schemaName.endsWith('Object')) {
        return schemaName;
    }

    const stripped = schemaName.slice(0, -'Object'.length);
    return PHP_RESERVED_WORDS.has(stripped.toLowerCase()) ? schemaName : stripped;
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

// a schema with no properties/items/oneOf and a generic (or no) type carries
// no real information (ex: the `{"type":"object"}` OpenAPI convention for
// "returns an empty body") - treated the same as no schema at all (void)
function isMeaningfulSchema(schema: OpenAPIV3.SchemaObject): boolean {
    if (schema.properties && Object.keys(schema.properties).length > 0) return true;
    if (schema.type === 'array' && schema.items) return true;
    if (schema.oneOf || schema.anyOf || schema.allOf) return true;
    return schema.type !== undefined && schema.type !== 'object';
}

// picks the first 2xx response that carries a JSON schema. A `$ref` (or an
// array of one) is denormalized to that DTO; an inline object schema (ex:
// the spec composing `{ website, mod }` ad hoc instead of via a `$ref`) is
// given a synthesized name (`syntheticName`) and registered into
// `inlineResponses` so it flows through the rest of the pipeline exactly
// like a named component schema (see `processSchema`); anything else with
// real content (ex: a bare array of strings) is decoded and handed back as
// a raw array (we can't derive a precise type for it); a response with no
// meaningful schema (ex: an empty 204 object) is void.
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

function mapPathParamScalarType(schema: OpenAPIV3.SchemaObject): string {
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

// OpenAPI documents every path segment as a plain string regardless of its
// real type, so there's no schema signal to type these precisely. "id" is
// numeric everywhere across these APIs, so it gets the friendlier `int`;
// anything else (ex: "email") keeps its own declared scalar type.
function extractPathParams(operation: OpenAPIV3.OperationObject, excludeName: string | null): PathParam[] {
    const params = (operation.parameters ?? []) as OpenAPIV3.ParameterObject[];

    return params
        .filter(param => param.in === 'path' && param.name !== excludeName)
        .map(param => ({
            name: param.name,
            phpType: param.name === 'id' ? 'int' : mapPathParamScalarType((param.schema as OpenAPIV3.SchemaObject) ?? {}),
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
