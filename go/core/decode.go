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

// Decode decodes a response body. An empty body gives T's zero value.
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

// DecodeList decodes a list response body. An empty body gives an empty slice.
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

// DecodeRaw decodes a response body with no typed schema. An empty body gives nil.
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

// Map is a JSON object in a response. It also accepts [], which the API sends
// for some empty objects.
type Map[V any] map[string]V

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

// List is a list in a response. It also accepts an object, which the API sends
// for a list with gaps in its keys (ex: {"0": 1, "2": 3}). Values are taken
// in key order.
type List[T any] []T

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

// numeric keys come first, in numeric order ("2" before "10")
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
