package core

import (
	"encoding/json"
	"testing"
)

func TestOptIsOmittedSentOrNull(t *testing.T) {
	input := struct {
		Unset   Opt[string] `json:"unset,omitzero"`
		Zero    Opt[bool]   `json:"zero,omitzero"`
		Null    Opt[string] `json:"null,omitzero"`
		Default Opt[int]    `json:"default"`
	}{Zero: Bool(false), Null: Null[string]()}

	data, err := json.Marshal(input)
	if err != nil {
		t.Fatal(err)
	}

	assertEqual(t, string(data), `{"zero":false,"null":null,"default":null}`)
}
