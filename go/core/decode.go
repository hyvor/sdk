package core

import (
	"bytes"
	"cmp"
	"encoding/json"
	"fmt"
	"slices"
	"strconv"
	"strings"
)

// Decode decodes a JSON response body into a new T. An empty body decodes to
// T's zero value.
func Decode[T any](raw []byte) (*T, error) {
	v := new(T)
	if isEmptyBody(raw) {
		return v, nil
	}
	if err := json.Unmarshal(raw, v); err != nil {
		return nil, fmt.Errorf("hyvor: decode response: %w", err)
	}
	return v, nil
}

// DecodeList decodes a JSON array response body. An empty (or null) body
// decodes to an empty, non-nil slice.
func DecodeList[T any](raw []byte) ([]T, error) {
	list := []T{}
	if isEmptyBody(raw) {
		return list, nil
	}
	if err := json.Unmarshal(raw, &list); err != nil {
		return nil, fmt.Errorf("hyvor: decode response: %w", err)
	}
	if list == nil {
		list = []T{}
	}
	return list, nil
}

// DecodeRaw decodes a JSON response body of an endpoint with no typed
// response schema, as encoding/json decodes into an any (map[string]any,
// []any, float64, ...). An empty body decodes to nil.
func DecodeRaw(raw []byte) (any, error) {
	if isEmptyBody(raw) {
		return nil, nil
	}
	var v any
	if err := json.Unmarshal(raw, &v); err != nil {
		return nil, fmt.Errorf("hyvor: decode response: %w", err)
	}
	return v, nil
}

func isEmptyBody(raw []byte) bool {
	return len(bytes.TrimSpace(raw)) == 0
}

// Map is a free-form JSON object in a response DTO.
//
// It decodes like a map[string]V, except that it also accepts an empty JSON
// array: the API (written in PHP) encodes an empty object as [] in some
// responses.
type Map[V any] map[string]V

// UnmarshalJSON implements json.Unmarshaler.
func (m *Map[V]) UnmarshalJSON(data []byte) error {
	trimmed := bytes.TrimSpace(data)

	if bytes.Equal(trimmed, []byte("null")) {
		*m = nil
		return nil
	}

	if len(trimmed) > 0 && trimmed[0] == '[' {
		var list []json.RawMessage
		if err := json.Unmarshal(trimmed, &list); err != nil {
			return err
		}
		if len(list) != 0 {
			return fmt.Errorf("hyvor: cannot decode a non-empty JSON array into an object")
		}
		*m = Map[V]{}
		return nil
	}

	var plain map[string]V
	if err := json.Unmarshal(trimmed, &plain); err != nil {
		return err
	}
	*m = plain
	return nil
}

// List is a list in a response DTO.
//
// It decodes like a []T, except that it also accepts a JSON object: the API
// (written in PHP) encodes a list whose keys aren't sequential (ex: after
// items were filtered out) as an object, ex: {"0": 1, "2": 3}. Its values
// are taken in key order (numerically, for numeric keys).
type List[T any] []T

// UnmarshalJSON implements json.Unmarshaler.
func (l *List[T]) UnmarshalJSON(data []byte) error {
	trimmed := bytes.TrimSpace(data)

	if bytes.Equal(trimmed, []byte("null")) {
		*l = nil
		return nil
	}

	if len(trimmed) > 0 && trimmed[0] == '{' {
		var object map[string]T
		if err := json.Unmarshal(trimmed, &object); err != nil {
			return err
		}

		keys := make([]string, 0, len(object))
		for key := range object {
			keys = append(keys, key)
		}
		slices.SortFunc(keys, compareListKeys)

		list := make(List[T], 0, len(keys))
		for _, key := range keys {
			list = append(list, object[key])
		}
		*l = list
		return nil
	}

	var plain []T
	if err := json.Unmarshal(trimmed, &plain); err != nil {
		return err
	}
	*l = plain
	return nil
}

// compareListKeys orders numeric keys numerically ("2" before "10"), and
// any other keys after them, lexically.
func compareListKeys(a, b string) int {
	na, errA := strconv.Atoi(a)
	nb, errB := strconv.Atoi(b)

	switch {
	case errA == nil && errB == nil:
		return cmp.Compare(na, nb)
	case errA == nil:
		return -1
	case errB == nil:
		return 1
	default:
		return strings.Compare(a, b)
	}
}
