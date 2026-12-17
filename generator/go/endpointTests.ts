import { isIdFromApiKey, ProcessedSchema, ProductConfig, resourceIdParam } from '../schema.ts';
import { requiredQuerySample, Sample, SAMPLE_ID, SAMPLE_PATH_STRING, SAMPLE_STRING, sampledPath } from '../testSamples.ts';
import { multipartKey, queryKey } from './methodGen.ts';
import { goExported } from './names.ts';
import { DtoNames } from './types.ts';
import { CORE_IMPORT, GO_MODULE, GoFile } from './write.ts';

export function generateEndpointsTestFile(
    product: string,
    processed: ProcessedSchema,
    config: ProductConfig,
    names: DtoNames,
): string {
    const file = new GoFile(`${product}_test`, product);
    const pkg = file.use(`${GO_MODULE}/${product}`);
    const coretest = file.use(`${GO_MODULE}/core/coretest`);
    const clientType = `*${pkg}.Client`;
    const resourceName = processed.selfGroupName;
    const registry = { ...processed.requests, ...processed.responses };

    const rows = [
        ...processed.endpoints.resource.flatMap(group => group.endpoints.map(endpoint => {
            const self = group.name === resourceName;
            return {
                label: self ? goExported(endpoint.methodName) : `${goExported(group.name)}.${goExported(endpoint.methodName)}`,
                target: self ? 'resource(c)' : `resource(c).${goExported(group.name)}`,
                endpoint,
                org: false,
            };
        })),
        ...processed.endpoints.org.flatMap(group => group.endpoints.map(endpoint => (
            { label: `Org.${goExported(group.name)}.${goExported(endpoint.methodName)}`, target: `c.Org.${goExported(group.name)}`, endpoint, org: true }
        ))),
    ];

    const lines = rows.map(row => {
        const { endpoint } = row;
        const args = [
            'ctx',
            ...endpoint.pathParams.map(param => (param.phpType === 'int' ? String(SAMPLE_ID) : JSON.stringify(SAMPLE_PATH_STRING))),
            ...(endpoint.requestSchemaName ? [`${pkg}.${names[endpoint.requestSchemaName]}{}`] : []),
            ...(endpoint.multipartSchema ? [`${pkg}.${names[multipartKey(endpoint)]}{}`] : []),
            ...(endpoint.queryParams.length > 0 ? [`${pkg}.${names[queryKey(endpoint)]}{${renderFields(requiredQuerySample(endpoint, registry))}}`] : []),
        ];
        const call = `${row.target}.${goExported(endpoint.methodName)}(${args.join(', ')})`;
        const fn = endpoint.response.shape === 'void'
            ? `func(c ${clientType}) (any, error) { return nil, ${call} }`
            : `func(c ${clientType}) (any, error) { return ${call} }`;
        const body = endpoint.multipartSchema ? 'multipart' : endpoint.requestSchemaName ? 'json' : 'none';
        const response = endpoint.response.shape === 'void' ? '' : endpoint.response.shape;

        return `\t\t{${JSON.stringify(row.label)}, ${fn}, ${JSON.stringify(endpoint.httpMethod)}, ${JSON.stringify(sampledPath(endpoint, registry))}, ${JSON.stringify(body)}, ${JSON.stringify(response)}, ${row.org}},`;
    });

    const id = resourceIdParam(config).stringOnly ? SAMPLE_STRING : SAMPLE_ID;
    const resourcePrefix = config.scope === 'path' ? `${config.pathPrefix}/${id}` : '';
    const headerAssertion = config.scope === 'header'
        ? [
            `\t\t\twantHeader := ${JSON.stringify(String(id))}`,
            '\t\t\tif c.org {',
            '\t\t\t\twantHeader = ""',
            '\t\t\t}',
            `\t\t\tassertEqual(t, request.Header.Get(${JSON.stringify(config.headerName)}), wantHeader)`,
        ]
        : [];

    const reflect = file.use('reflect');
    const strings = file.use('strings');
    const testing = file.use('testing');

    const resourceArg = isIdFromApiKey(config)
        ? `${file.use(CORE_IMPORT)}.WithDefaultHeaders(map[string]string{${JSON.stringify(config.headerName)}: ${JSON.stringify(String(id))}})`
        : JSON.stringify(id);

    const body = [
        `func TestEndpoints(t *${testing}.T) {`,
        `\tresource := func(c ${clientType}) *${pkg}.${goExported(resourceName)}Client { return c.${goExported(resourceName)}(${resourceArg}) }`,
        '',
        '\tcases := []struct {',
        '\t\tname     string',
        `\t\tcall     func(c ${clientType}) (any, error)`,
        '\t\tmethod   string',
        '\t\tpath     string',
        '\t\tbody     string',
        '\t\tresponse string',
        '\t\torg      bool',
        '\t}{',
        ...lines,
        '\t}',
        '',
        '\tfor _, c := range cases {',
        `\t\tt.Run(c.name, func(t *${testing}.T) {`,
        `\t\t\thttp := ${coretest}.NewFakeHTTPClient()`,
        '\t\t\tif c.response == "list" {',
        '\t\t\t\thttp.QueueJSON(200, []any{map[string]any{}})',
        '\t\t\t} else {',
        '\t\t\t\thttp.QueueJSON(200, map[string]any{})',
        '\t\t\t}',
        '',
        '\t\t\tresult, err := c.call(newClient(t, http))',
        '\t\t\tif err != nil {',
        '\t\t\t\tt.Fatal(err)',
        '\t\t\t}',
        '',
        '\t\t\tswitch c.response {',
        '\t\t\tcase "":',
        '\t\t\t\tassertEqual(t, result, nil)',
        '\t\t\tcase "list":',
        `\t\t\t\tassertEqual(t, ${reflect}.ValueOf(result).Len(), 1)`,
        '\t\t\tdefault:',
        `\t\t\t\tassertEqual(t, ${reflect}.ValueOf(result).IsNil(), false)`,
        '\t\t\t}',
        '',
        '\t\t\trequest := http.LastRequest()',
        '\t\t\tassertEqual(t, request.Method, c.method)',
        '\t\t\tprefix := ' + JSON.stringify(resourcePrefix),
        '\t\t\tif c.org {',
        '\t\t\t\tprefix = ""',
        '\t\t\t}',
        `\t\t\tassertEqual(t, request.URL, ${JSON.stringify(`https://${product}.hyvor.com`)}+prefix+c.path)`,
        ...headerAssertion,
        '',
        '\t\t\tcontentType := request.Header.Get("Content-Type")',
        '\t\t\tswitch c.body {',
        '\t\t\tcase "json":',
        '\t\t\t\tassertEqual(t, contentType, "application/json")',
        '\t\t\tcase "multipart":',
        `\t\t\t\tassertEqual(t, ${strings}.HasPrefix(contentType, "multipart/form-data; boundary="), true)`,
        '\t\t\tdefault:',
        '\t\t\t\tassertEqual(t, len(request.Body), 0)',
        '\t\t\t}',
        '\t\t})',
        '\t}',
        '}',
    ].join('\n');

    return file.render(body);
}

function renderFields(sample: Sample | null): string {
    if (!sample || sample.kind !== 'object') {
        return '';
    }

    return sample.entries.map(([name, value]) => `${goExported(name)}: ${renderScalar(value)}`).join(', ');
}

function renderScalar(sample: Sample): string {
    switch (sample.kind) {
        case 'enum':
            return JSON.stringify(sample.value);
        case 'number':
            return '1';
        case 'boolean':
            return 'true';
        default:
            return JSON.stringify(SAMPLE_STRING);
    }
}
