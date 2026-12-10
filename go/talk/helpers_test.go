package talk_test

import (
	"context"
	"testing"

	"github.com/hyvor/sdk-go/core"
	"github.com/hyvor/sdk-go/core/coretest"
	"github.com/hyvor/sdk-go/talk"
)

var ctx = context.Background()

const websiteID = 42

func newClient(t *testing.T, http *coretest.FakeHTTPClient) *talk.Client {
	t.Helper()

	client, err := talk.NewClient(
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
