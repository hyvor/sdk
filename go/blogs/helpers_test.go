package blogs_test

import (
	"context"
	"testing"

	"github.com/hyvor/sdk-go/blogs"
	"github.com/hyvor/sdk-go/core"
	"github.com/hyvor/sdk-go/core/coretest"
)

var ctx = context.Background()

const subdomain = "my-blog"

func newClient(t *testing.T, http *coretest.FakeHTTPClient) *blogs.Client {
	t.Helper()

	client, err := blogs.NewClient(
		core.WithHTTPClient(http),
		core.WithTokenProvider(core.StaticTokenProvider("test-jwt-token")),
	)
	if err != nil {
		t.Fatal(err)
	}
	return client
}

func assertEqual[T comparable](t *testing.T, got, want T) {
	t.Helper()
	if got != want {
		t.Errorf("got %v, want %v", got, want)
	}
}
