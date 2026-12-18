package core

import "encoding/json"

// Opt is an optional field of a request Input DTO. Its zero value leaves the
// field out of the request, NewOpt (or String, Int, Float, Bool) sets it, so
// a zero value like false or 0 can still be sent, and Null sends null:
//
//	talk.CreateWebsiteInput{Name: "My Blog", Domain: "blog.example.com", StartTrial: core.Bool(false)}
type Opt[T any] struct {
	value T
	state optState
}

type optState uint8

const (
	optOmitted optState = iota
	optNull
	optSet
)

// NewOpt returns an Opt set to v.
func NewOpt[T any](v T) Opt[T] {
	return Opt[T]{value: v, state: optSet}
}

// Null returns an Opt sent as null.
func Null[T any]() Opt[T] {
	return Opt[T]{state: optNull}
}

func String(v string) Opt[string] { return NewOpt(v) }

func Int(v int) Opt[int] { return NewOpt(v) }

func Float(v float64) Opt[float64] { return NewOpt(v) }

func Bool(v bool) Opt[bool] { return NewOpt(v) }

// IsZero reports whether the field is left out of the request (used by
// encoding/json's omitzero).
func (o Opt[T]) IsZero() bool {
	return o.state == optOmitted
}

func (o Opt[T]) MarshalJSON() ([]byte, error) {
	if o.state != optSet {
		return []byte("null"), nil
	}
	return json.Marshal(o.value)
}

func (o Opt[T]) get() (any, bool) {
	return o.value, o.state == optSet
}
