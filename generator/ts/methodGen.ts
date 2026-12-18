import { OpenAPIV3 } from 'openapi-types';
import { endpointDocText } from '../helpers.ts';
import { Endpoint, isFileSchema, PathParam, QueryParam } from '../schema.ts';
import { TsFile } from './write.ts';
import { DtoImportMap, resolveSchemaType } from './types.ts';
import { core } from './core.ts';

export interface CallerContext {
    requestReceiver: string;
    transportReceiver: string;
    idempotentArgs: string;
}

export const TRANSPORT_CALLER: CallerContext = {
    requestReceiver: 'this.transport',
    transportReceiver: 'this.transport',
    idempotentArgs: ', null, {}, true',
};

export const CLIENT_CALLER: CallerContext = {
    requestReceiver: 'this.client',
    transportReceiver: 'this.client.transport',
    idempotentArgs: ', true',
};

// methods on the resource client itself still send through its own request(), which adds the API key and headers
export const SELF_CALLER: CallerContext = {
    requestReceiver: 'this',
    transportReceiver: 'this.transport',
    idempotentArgs: ', true',
};

function pathParamType(param: PathParam): string {
    switch (param.type) {
        case 'int':
        case 'float': return 'number';
        case 'bool': return 'boolean';
        default: return 'string';
    }
}

// ex: `/issues/${id}/send`, with string params (ex: an email) URL-encoded
function buildPathExpr(suffix: string, pathParams: PathParam[]): string {
    if (pathParams.length === 0) {
        return `'${suffix}'`;
    }

    const paramsByName = new Map(pathParams.map(param => [param.name, param]));
    const parts: string[] = [];
    const placeholderPattern = /\{(\w+)\}/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = placeholderPattern.exec(suffix)) !== null) {
        parts.push(suffix.slice(lastIndex, match.index));

        const param = paramsByName.get(match[1]);
        if (!param) {
            throw new Error(`Path param "{${match[1]}}" in "${suffix}" has no matching parameter.`);
        }

        parts.push(param.type === 'string' ? `\${encodeURIComponent(${param.name})}` : `\${${param.name}}`);
        lastIndex = placeholderPattern.lastIndex;
    }

    parts.push(suffix.slice(lastIndex));

    return '`' + parts.join('') + '`';
}

function queryType(queryParams: QueryParam[], file: TsFile, dtoImports: DtoImportMap): string {
    const props = queryParams.map(param =>
        `${param.name}${param.required ? '' : '?'}: ${resolveSchemaType(param.schema, file, dtoImports)}`,
    );

    return `{ ${props.join('; ')} }`;
}

function multipartType(schema: OpenAPIV3.SchemaObject, file: TsFile, dtoImports: DtoImportMap): string {
    const required = new Set(schema.required ?? []);
    const props = Object.entries(schema.properties ?? {}).map(([propName, propSchema]) => {
        const type = isFileSchema(propSchema as OpenAPIV3.SchemaObject)
            ? file.use(core('UploadedFile'), 'type')
            : resolveSchemaType(propSchema as OpenAPIV3.SchemaObject, file, dtoImports);
        return `${propName}${required.has(propName) ? '' : '?'}: ${type}`;
    });

    return `{ ${props.join('; ')} }`;
}

function multipartPartsExpr(schema: OpenAPIV3.SchemaObject, files: boolean): string {
    const entries = Object.entries(schema.properties ?? {})
        .filter(([, propSchema]) => isFileSchema(propSchema as OpenAPIV3.SchemaObject) === files)
        .map(([propName]) => `${propName}: data.${propName}`);

    return entries.length === 0 ? '{}' : `{ ${entries.join(', ')} }`;
}

export function renderMethod(
    endpoint: Endpoint,
    docPath: string,
    wrapPath: (pathExpr: string) => string,
    caller: CallerContext,
    file: TsFile,
    dtoImports: DtoImportMap,
): string {
    const name = endpoint.methodName;
    const multipart = endpoint.multipartSchema;
    const hasData = endpoint.requestSchemaName !== null;
    const hasQuery = endpoint.queryParams.length > 0;
    const queryRequired = endpoint.queryParams.some(param => param.required);

    const requestOptionsType = file.use(core('RequestOptions'), 'type');
    const params = [
        ...endpoint.pathParams.map(param => `${param.name}: ${pathParamType(param)}`),
        ...(hasData ? [`data: ${file.use(dtoImports[endpoint.requestSchemaName!], 'type')}`] : []),
        ...(multipart ? [`data: ${multipartType(multipart, file, dtoImports)}`] : []),
        ...(hasQuery ? [`query: ${queryType(endpoint.queryParams, file, dtoImports)}${queryRequired ? '' : ' = {}'}`] : []),
        `options?: ${requestOptionsType}`,
    ].join(', ');

    let returnType = 'void';
    let denormalizeType: string | null = null;

    if (endpoint.response.shape === 'object' && endpoint.response.className) {
        returnType = file.use(dtoImports[endpoint.response.className], 'type');
        denormalizeType = returnType;
    } else if (endpoint.response.shape === 'list' && endpoint.response.className) {
        const itemType = file.use(dtoImports[endpoint.response.className], 'type');
        returnType = `${itemType}[]`;
        denormalizeType = itemType;
    } else if (endpoint.response.shape === 'raw') {
        returnType = 'unknown';
    }

    const queryExpr = hasQuery ? ` + ${file.use(core('buildQueryString'), 'value')}(query)` : '';
    const pathExpr = wrapPath(buildPathExpr(endpoint.suffix, endpoint.pathParams)) + queryExpr;
    const dataExpr = hasData ? 'data' : 'null';
    const optionsArgs = endpoint.idempotent ? `options${caller.idempotentArgs}` : 'options';
    const requestCall = multipart
        ? `${caller.requestReceiver}.requestMultipart('${endpoint.httpMethod}', ${pathExpr}, ${multipartPartsExpr(multipart, false)}, ${multipartPartsExpr(multipart, true)}, ${optionsArgs})`
        : `${caller.requestReceiver}.request('${endpoint.httpMethod}', ${pathExpr}, ${dataExpr}, ${optionsArgs})`;

    const bodyLines: string[] = [];
    if (endpoint.response.shape === 'void') {
        bodyLines.push(`        await ${requestCall};`);
    } else if (endpoint.response.shape === 'raw') {
        bodyLines.push(`        return await ${requestCall};`);
    } else {
        bodyLines.push(`        const result = await ${requestCall};`);
        bodyLines.push('');
        if (endpoint.response.shape === 'object') {
            bodyLines.push(`        return ${caller.transportReceiver}.denormalize<${denormalizeType}>(result);`);
        } else {
            bodyLines.push(`        return ${caller.transportReceiver}.denormalizeList<${denormalizeType}>(result);`);
        }
    }

    return [
        '    /**',
        ...endpointDocText(endpoint.summary, endpoint.description).map(line => line ? `     * ${line}` : '     *'),
        `     * ${endpoint.httpMethod} ${docPath}`,
        '     */',
        `    async ${name}(${params}): Promise<${returnType}> {`,
        ...bodyLines,
        '    }',
    ].join('\n');
}
