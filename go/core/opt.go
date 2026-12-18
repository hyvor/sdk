package core

import "encoding/json"

// Opt is an optional request field. Unset, it isn't sent. Set it with String,
// Int, Float, Bool or NewOpt (zero values included), or send null with Null:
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

// IsZero reports whether the field is unset, for omitzero.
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
