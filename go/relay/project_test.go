package relay_test

import (
	"testing"

	"github.com/hyvor/sdk-go/core"
	"github.com/hyvor/sdk-go/core/coretest"
	"github.com/hyvor/sdk-go/relay"
)

func TestTheProjectIDIsSentInTheXProjectIDHeader(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(200, map[string]any{})

	if err := newClient(t, http).Project(projectID).Webhooks.Delete(ctx, 1); err != nil {
		t.Fatal(err)
	}

	request := http.LastRequest()
	assertEqual(t, request.URL, "https://relay.hyvor.com/api/console/webhooks/1")
	assertEqual(t, request.Header.Get("X-Project-Id"), "42")
}

func TestProjectHeadersAreSentWithEveryRequest(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(200, map[string]any{})

	project := newClient(t, http).Project(projectID, core.WithDefaultHeaders(map[string]string{"X-Custom": "value"}))
	if err := project.Webhooks.Delete(ctx, 1); err != nil {
		t.Fatal(err)
	}

	request := http.LastRequest()
	assertEqual(t, request.Header.Get("X-Custom"), "value")
	assertEqual(t, request.Header.Get("X-Project-Id"), "42")
}

func TestOrgEndpointsAreNotScopedToAProject(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(201, map[string]any{})

	input := relay.CreateProjectInput{Name: "My Project", SendType: relay.ProjectSendTypeTransactional}
	if _, err := newClient(t, http).Org.Projects.Create(ctx, input); err != nil {
		t.Fatal(err)
	}

	request := http.LastRequest()
	assertEqual(t, request.URL, "https://relay.hyvor.com/api/console/project")
	assertEqual(t, request.Header.Get("X-Project-Id"), "")
}

func TestAResourceAPIKeyOverridesTheClientAuth(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(200, map[string]any{})

	if err := newClient(t, http).Project(projectID, core.WithAPIKey("project-api-key")).Webhooks.Delete(ctx, 1); err != nil {
		t.Fatal(err)
	}

	assertEqual(t, http.LastRequest().Header.Get("Authorization"), "Bearer project-api-key")
}

func TestDecodesANestedResponse(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(200, map[string]any{
		"id":         1,
		"subject":    "Welcome",
		"recipients": []any{map[string]any{"id": 2, "type": "to", "address": "user@example.com", "name": "", "status": "bounced", "try_count": 1}},
	})

	send, err := newClient(t, http).Project(projectID).Sends.Get(ctx, 1)
	if err != nil {
		t.Fatal(err)
	}

	assertEqual(t, *send.Subject, "Welcome")
	assertEqual(t, send.Recipients[0].Address, "user@example.com")
	assertEqual(t, send.Recipients[0].Status, relay.SendRecipientStatusBounced)
}
