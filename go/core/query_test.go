package core

import "testing"

func TestQueryStringIsEmptyWithoutValues(t *testing.T) {
	query := struct {
		Limit *int `json:"limit,omitempty"`
	}{}

	assertEqual(t, QueryString(query), "")
}

func TestQueryStringEncodesScalarsAndListsSkippingNils(t *testing.T) {
	query := struct {
		Limit  *int     `json:"limit,omitempty"`
		Search *string  `json:"search,omitempty"`
		Tags   []string `json:"tags,omitzero"`
		Active *bool    `json:"active,omitempty"`
		Cursor *string  `json:"cursor,omitempty"`
	}{Limit: Ptr(10), Search: Ptr("a b&c"), Tags: []string{"x", "y"}, Active: Ptr(true)}

	assertEqual(t, QueryString(query), "?limit=10&search=a%20b%26c&tags%5B%5D=x&tags%5B%5D=y&active=true")
}
