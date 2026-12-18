export const CORE_PACKAGE = '@hyvor/sdk-core';

export function core(exportName: string): { packageName: string, exportName: string } {
    return { packageName: CORE_PACKAGE, exportName };
}
