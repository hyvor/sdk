import { OpenAPIV3 } from 'openapi-types';
import { endpointDocText } from '../helpers.ts';
import { Endpoint, isFileSchema, PathParam, queryParamsSchema } from '../schema.ts';
import { PhpFile } from './write.ts';
import { DtoImportMap } from './types.ts';
import { renderRequestArrayShapeLines, resolvePropType } from './requestShape.ts';

const QUERY_STRING_FQCN = 'Hyvor\\Sdk\\Http\\QueryString';
const UPLOADED_FILE_FQCN = 'Hyvor\\Sdk\\Http\\UploadedFile';

export interface CallerContext {
    requestReceiver: string;
    transportReceiver: string;
}

export const TRANSPORT_CALLER: CallerContext = {
    requestReceiver: '$this->transport',
    transportReceiver: '$this->transport',
};

export const CLIENT_CALLER: CallerContext = {
    requestReceiver: '$this->client',
    transportReceiver: '$this->client->transport',
};

// methods on the resource client itself still send through its own request(), which adds the API key and headers
export const SELF_CALLER: CallerContext = {
    requestReceiver: '$this',
    transportReceiver: '$this->transport',
};

// ex: '/issues/' . $id . '/send', with string params (ex: an email) URL-encoded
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
        const literal = suffix.slice(lastIndex, match.index);
        if (literal) parts.push(`'${literal}'`);

        const param = paramsByName.get(match[1]);
        if (!param) {
            throw new Error(`Path param "{${match[1]}}" in "${suffix}" has no matching parameter.`);
        }

        parts.push(param.type === 'string' ? `rawurlencode($${param.name})` : `$${param.name}`);
        lastIndex = placeholderPattern.lastIndex;
    }

    const trailing = suffix.slice(lastIndex);
    if (trailing) parts.push(`'${trailing}'`);

    return parts.join(' . ');
}

function renderMultipartShapeLines(
    schema: OpenAPIV3.SchemaObject,
    file: PhpFile,
    schemaRegistry: Record<string, OpenAPIV3.SchemaObject>,
): string[] {
    const required = new Set(schema.required ?? []);

    return Object.entries(schema.properties ?? {}).map(([propName, propSchema]) => {
        const optional = required.has(propName) ? '' : '?';
        const type = isFileSchema(propSchema as OpenAPIV3.SchemaObject)
            ? file.use(UPLOADED_FILE_FQCN)
            : resolvePropType(propSchema, schemaRegistry);
        return `${propName}${optional}: ${type},`;
    });
}

function multipartPartsExpr(schema: OpenAPIV3.SchemaObject, files: boolean): string {
    const required = new Set(schema.required ?? []);
    const entries = Object.entries(schema.properties ?? {})
        .filter(([, propSchema]) => isFileSchema(propSchema as OpenAPIV3.SchemaObject) === files)
        .map(([propName]) => `'${propName}' => $data['${propName}']${required.has(propName) ? '' : ' ?? null'}`);

    return `[${entries.join(', ')}]`;
}

export function renderMethod(
    endpoint: Endpoint,
    docPath: string,
    wrapPath: (pathExpr: string) => string,
    caller: CallerContext,
    file: PhpFile,
    dtoImports: DtoImportMap,
    schemaRegistry: Record<string, OpenAPIV3.SchemaObject>,
): string {
    const name = endpoint.methodName;
    const multipart = endpoint.multipartSchema;
    const hasData = endpoint.requestSchemaName !== null || multipart !== null;
    const dataExpr = hasData ? '$data' : 'null';
    const hasQuery = endpoint.queryParams.length > 0;
    const queryRequired = endpoint.queryParams.some(param => param.required);

    const params = [
        ...endpoint.pathParams.map(param => `${param.type} $${param.name}`),
        ...(hasData ? ['array $data'] : []),
        ...(hasQuery ? [queryRequired ? 'array $query' : 'array $query = []'] : []),
        '?RequestOptions $options = null',
    ].join(', ');

    let returnType = 'void';
    let returnDoc: string | null = null;
    let itemType: string | null = null;

    if (endpoint.response.shape === 'object' && endpoint.response.className) {
        returnType = file.use(dtoImports[endpoint.response.className]);
    } else if (endpoint.response.shape === 'list' && endpoint.response.className) {
        itemType = file.use(dtoImports[endpoint.response.className]);
        returnType = 'array';
        returnDoc = `${itemType}[]`;
    } else if (endpoint.response.shape === 'raw') {
        returnType = 'array';
        returnDoc = 'array<mixed>';
    }

    const docLines = [
        ...endpointDocText(endpoint.summary, endpoint.description).map(line => line ? `     * ${line}` : '     *'),
        `     * ${endpoint.httpMethod} ${docPath}`,
    ];

    if (hasData) {
        docLines.push('     *');
        docLines.push('     * @param array{');
        const lines = multipart
            ? renderMultipartShapeLines(multipart, file, schemaRegistry)
            : renderRequestArrayShapeLines(schemaRegistry[endpoint.requestSchemaName!], schemaRegistry);
        for (const line of lines) {
            docLines.push(`     *     ${line}`);
        }
        docLines.push('     * } $data');
    }

    if (hasQuery) {
        docLines.push('     *');
        docLines.push('     * @param array{');
        for (const line of renderRequestArrayShapeLines(queryParamsSchema(endpoint.queryParams), schemaRegistry)) {
            docLines.push(`     *     ${line}`);
        }
        docLines.push('     * } $query');
    }

    if (returnDoc) {
        docLines.push('     *');
        docLines.push(`     * @return ${returnDoc}`);
    }

    docLines.push('     *');
    docLines.push('     * @throws HyvorApiException');

    const queryExpr = hasQuery ? ` . ${file.use(QUERY_STRING_FQCN)}::build($query)` : '';
    const pathExpr = wrapPath(buildPathExpr(endpoint.suffix, endpoint.pathParams)) + queryExpr;
    const idempotentArg = endpoint.idempotent ? ', idempotent: true' : '';
    const requestCall = multipart
        ? `${caller.requestReceiver}->requestMultipart('${endpoint.httpMethod}', ${pathExpr}, ${multipartPartsExpr(multipart, false)}, ${multipartPartsExpr(multipart, true)}, $options${idempotentArg})`
        : `${caller.requestReceiver}->request('${endpoint.httpMethod}', ${pathExpr}, ${dataExpr}, $options${idempotentArg})`;

    const bodyLines: string[] = [];
    if (endpoint.response.shape === 'void') {
        bodyLines.push(`        ${requestCall};`);
    } else if (endpoint.response.shape === 'raw') {
        bodyLines.push(`        return ${requestCall};`);
    } else {
        bodyLines.push(`        $result = ${requestCall};`);
        bodyLines.push('');
        if (endpoint.response.shape === 'object') {
            bodyLines.push(`        return ${caller.transportReceiver}->denormalize($result, ${returnType}::class);`);
        } else {
            bodyLines.push(`        return ${caller.transportReceiver}->denormalizeList($result, ${itemType}::class);`);
        }
    }

    return [
        '    /**',
        ...docLines,
        '     */',
        `    public function ${name}(${params}): ${returnType}`,
        '    {',
        ...bodyLines,
        '    }',
    ].join('\n');
}
