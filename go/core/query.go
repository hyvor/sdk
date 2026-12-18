package core

import (
	"fmt"
	"net/url"
	"reflect"
	"strings"
)

// QueryString builds a query string (ex: "?limit=10&tags[]=a") from a Query
// struct, skipping unset fields.
func QueryString(query any) string {
	var pairs []string

	eachField(query, func(name string, value reflect.Value) {
		if value.Kind() == reflect.Slice {
			for i := range value.Len() {
				pairs = append(pairs, escape(name+"[]")+"="+escape(fmt.Sprint(value.Index(i).Interface())))
			}
			return
		}
		pairs = append(pairs, escape(name)+"="+escape(fmt.Sprint(value.Interface())))
	})

	if len(pairs) == 0 {
		return ""
	}
	return "?" + strings.Join(pairs, "&")
}

func escape(s string) string {
	return strings.ReplaceAll(url.QueryEscape(s), "+", "%20")
}

func eachField(v any, fn func(name string, value reflect.Value)) {
	value := reflect.ValueOf(v)

	for i := range value.NumField() {
		name, _, _ := strings.Cut(value.Type().Field(i).Tag.Get("json"), ",")
		field := value.Field(i)

		if opt, ok := field.Interface().(interface{ get() (any, bool) }); ok {
			v, set := opt.get()
			if !set {
				continue
			}
			field = reflect.ValueOf(v)
		}

		fn(name, field)
	}
}
