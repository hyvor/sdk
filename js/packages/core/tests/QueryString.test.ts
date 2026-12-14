import { describe, expect, it } from 'vitest';
import { buildQueryString } from '../src/http.js';

describe('buildQueryString', () => {
    it('is empty without values', () => {
        expect(buildQueryString({})).toBe('');
        expect(buildQueryString({ search: null, status: undefined })).toBe('');
    });

    it('encodes scalars and lists, skipping nulls', () => {
        expect(buildQueryString({
            limit: 10,
            search: 'hello world',
            status: null,
            extensions: ['jpg', 'png'],
            archived: false,
        })).toBe('?limit=10&search=hello%20world&extensions%5B%5D=jpg&extensions%5B%5D=png&archived=false');
    });
});
