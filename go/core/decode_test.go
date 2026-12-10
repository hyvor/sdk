package core

import (
	"encoding/json"
	"testing"
)

type decodeTarget struct {
	ID       int         `json:"id"`
	Metadata Map[string] `json:"metadata"`
}

func TestDecode(t *testing.T) {
	v, err := Decode[decodeTarget]([]byte(`{"id":7,"metadata":{"a":"b"}}`))
	if err != nil {
		t.Fatal(err)
	}
	assertEqual(t, v.ID, 7)
	assertEqual(t, v.Metadata["a"], "b")
}

func TestDecodeEmptyBodyIsTheZeroValue(t *testing.T) {
	v, err := Decode[decodeTarget](nil)
	if err != nil {
		t.Fatal(err)
	}
	assertEqual(t, v.ID, 0)
}

func TestDecodeInvalidJSON(t *testing.T) {
	if _, err := Decode[decodeTarget]([]byte(`{`)); err == nil {
		t.Fatal("expected an error")
	}
}

func TestDecodeList(t *testing.T) {
	list, err := DecodeList[decodeTarget]([]byte(`[{"id":1},{"id":2}]`))
	if err != nil {
		t.Fatal(err)
	}
	assertEqual(t, len(list), 2)
	assertEqual(t, list[1].ID, 2)

	for _, raw := range []string{"", "null"} {
		list, err := DecodeList[decodeTarget]([]byte(raw))
		if err != nil {
			t.Fatal(err)
		}
		if list == nil || len(list) != 0 {
			t.Errorf("%q: expected an empty, non-nil list, got %#v", raw, list)
		}
	}
}

func TestDecodeRaw(t *testing.T) {
	v, err := DecodeRaw([]byte(`{"progress":42}`))
	if err != nil {
		t.Fatal(err)
	}
	assertEqual(t, v.(map[string]any)["progress"], any(float64(42)))

	v, err = DecodeRaw(nil)
	if err != nil || v != nil {
		t.Errorf("expected nil, got %v, %v", v, err)
	}
}

func TestMapAcceptsAnEmptyJSONArray(t *testing.T) {
	var v decodeTarget
	if err := json.Unmarshal([]byte(`{"metadata":[]}`), &v); err != nil {
		t.Fatal(err)
	}
	if v.Metadata == nil || len(v.Metadata) != 0 {
		t.Errorf("expected an empty, non-nil map, got %#v", v.Metadata)
	}
}

func TestMapAcceptsNull(t *testing.T) {
	var v decodeTarget
	if err := json.Unmarshal([]byte(`{"metadata":null}`), &v); err != nil {
		t.Fatal(err)
	}
	if v.Metadata != nil {
		t.Errorf("expected a nil map, got %#v", v.Metadata)
	}
}

func TestMapRejectsANonEmptyJSONArray(t *testing.T) {
	var v decodeTarget
	if err := json.Unmarshal([]byte(`{"metadata":["a"]}`), &v); err == nil {
		t.Fatal("expected an error")
	}
}

func TestMapMarshalsAsAnObject(t *testing.T) {
	raw, err := json.Marshal(Map[int]{"a": 1})
	if err != nil {
		t.Fatal(err)
	}
	assertEqual(t, string(raw), `{"a":1}`)
}

func TestListDecodesAnArray(t *testing.T) {
	var v struct {
		IDs List[int] `json:"ids"`
	}
	if err := json.Unmarshal([]byte(`{"ids":[3,1]}`), &v); err != nil {
		t.Fatal(err)
	}
	assertEqual(t, len(v.IDs), 2)
	assertEqual(t, v.IDs[0], 3)
}

func TestListDecodesAKeyedObjectInKeyOrder(t *testing.T) {
	var v struct {
		IDs List[int] `json:"ids"`
	}
	if err := json.Unmarshal([]byte(`{"ids":{"10":30,"2":20,"0":10}}`), &v); err != nil {
		t.Fatal(err)
	}
	assertEqual(t, len(v.IDs), 3)
	assertEqual(t, v.IDs[0], 10)
	assertEqual(t, v.IDs[1], 20)
	assertEqual(t, v.IDs[2], 30)
}

func TestListAcceptsNull(t *testing.T) {
	var v struct {
		IDs List[int] `json:"ids"`
	}
	if err := json.Unmarshal([]byte(`{"ids":null}`), &v); err != nil {
		t.Fatal(err)
	}
	if v.IDs != nil {
		t.Errorf("expected a nil list, got %#v", v.IDs)
	}
}

func TestListMarshalsAsAnArray(t *testing.T) {
	raw, err := json.Marshal(List[string]{"a", "b"})
	if err != nil {
		t.Fatal(err)
	}
	assertEqual(t, string(raw), `["a","b"]`)
}
