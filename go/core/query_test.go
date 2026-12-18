package core

import "testing"

func TestQueryStringIsEmptyWithoutValues(t *testing.T) {
	query := struct {
		Limit Opt[int] `json:"limit,omitzero"`
	}{}

	assertEqual(t, QueryString(query), "")
}

func TestQueryStringEncodesScalarsAndListsSkippingUnset(t *testing.T) {
	query := struct {
		Limit  Opt[int]    `json:"limit,omitzero"`
		Search Opt[string] `json:"search,omitzero"`
		Tags   []string    `json:"tags,omitzero"`
		Active Opt[bool]   `json:"active,omitzero"`
		Cursor Opt[string] `json:"cursor,omitzero"`
	}{Limit: Int(10), Search: String("a b&c"), Tags: []string{"x", "y"}, Active: Bool(true)}

	assertEqual(t, QueryString(query), "?limit=10&search=a%20b%26c&tags%5B%5D=x&tags%5B%5D=y&active=true")
}
